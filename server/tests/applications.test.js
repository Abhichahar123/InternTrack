const request = require('supertest');
const app = require('../src/app');
const db = require('./testDb');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

// Register a user and return their JWT.
async function registerAndGetToken(name, email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'secret123' });
  return res.body.data.token;
}

// Create an application as the given user and return the response.
function createApplication(token, data) {
  return request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${token}`)
    .send(data);
}

// A "YYYY-MM-DD" date string `days` days from today (UTC), like the date input sends.
function daysFromToday(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

let token;
let otherToken;

beforeEach(async () => {
  token = await registerAndGetToken('Asha', 'asha@example.com');
  otherToken = await registerAndGetToken('Ravi', 'ravi@example.com');
});

describe('Authentication on application routes', () => {
  it('returns 401 when no token is sent', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('POST /api/applications', () => {
  it('creates an application with default status and applied date', async () => {
    const res = await createApplication(token, {
      company: '  Google  ',
      role: 'SWE Intern',
      jobLink: 'https://careers.google.com/jobs/123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      company: 'Google', // trimmed
      role: 'SWE Intern',
      status: 'Applied', // default
      jobLink: 'https://careers.google.com/jobs/123',
    });
    expect(res.body.data.appliedDate).toBeDefined();
  });

  it('ignores a `user` field in the body (cannot create for someone else)', async () => {
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    const other = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${otherToken}`);

    const res = await createApplication(token, {
      company: 'Meta',
      role: 'Intern',
      user: other.body.data.user._id,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user).toBe(me.body.data.user._id);
  });

  it('returns 400 when company is missing', async () => {
    const res = await createApplication(token, { role: 'SWE Intern' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toContainEqual({ field: 'company', message: 'Company is required' });
  });

  it('returns 400 for an invalid jobLink', async () => {
    const res = await createApplication(token, {
      company: 'Google',
      role: 'SWE Intern',
      jobLink: 'not a url',
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toContain('jobLink');
  });

  it('returns 400 for an invalid status and notes over 500 characters', async () => {
    const res = await createApplication(token, {
      company: 'Google',
      role: 'SWE Intern',
      status: 'Maybe',
      notes: 'x'.repeat(501),
    });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['status', 'notes'])
    );
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await createApplication(token, { company: 'Google', role: 'SWE', status: 'Interview' });
    await createApplication(token, { company: 'Goldman Sachs', role: 'Analyst' });
    await createApplication(token, { company: 'Microsoft', role: 'SDE', status: 'Interview' });
    await createApplication(otherToken, { company: 'Google', role: 'PM', status: 'Interview' });
  });

  it("returns only the logged-in user's applications", async () => {
    const res = await request(app).get('/api/applications').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
  });

  it('filters by status', async () => {
    const res = await request(app)
      .get('/api/applications?status=Interview')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.every((a) => a.status === 'Interview')).toBe(true);
  });

  it('searches by company name (case-insensitive, partial match)', async () => {
    const res = await request(app)
      .get('/api/applications?search=GO')
      .set('Authorization', `Bearer ${token}`);

    const companies = res.body.data.map((a) => a.company).sort();
    expect(companies).toEqual(['Goldman Sachs', 'Google']);
  });

  it('combines status filter and search', async () => {
    const res = await request(app)
      .get('/api/applications?status=Interview&search=goo')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].company).toBe('Google');
  });

  it('returns 400 for an unknown status filter', async () => {
    const res = await request(app)
      .get('/api/applications?status=Unknown')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });
});

describe('Single application routes (GET / PUT / DELETE /api/applications/:id)', () => {
  let applicationId;

  beforeEach(async () => {
    const res = await createApplication(token, { company: 'Google', role: 'SWE Intern' });
    applicationId = res.body.data._id;
  });

  it('gets one of my applications', async () => {
    const res = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.company).toBe('Google');
  });

  it('updates one of my applications', async () => {
    const res = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Offer', notes: 'Offer received!' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'Offer', notes: 'Offer received!' });
  });

  it('returns 400 when an update sends invalid data', async () => {
    const res = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ company: '   ' });

    expect(res.status).toBe(400);
  });

  it('deletes one of my applications', async () => {
    const res = await request(app)
      .delete(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);

    const after = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(404);
  });

  it("returns 404 for another user's application on GET, PUT and DELETE", async () => {
    const url = `/api/applications/${applicationId}`;
    const auth = `Bearer ${otherToken}`;

    const getRes = await request(app).get(url).set('Authorization', auth);
    const putRes = await request(app).put(url).set('Authorization', auth).send({ status: 'Offer' });
    const deleteRes = await request(app).delete(url).set('Authorization', auth);

    expect(getRes.status).toBe(404);
    expect(putRes.status).toBe(404);
    expect(deleteRes.status).toBe(404);

    // The owner's application is unchanged.
    const ownerRes = await request(app).get(url).set('Authorization', `Bearer ${token}`);
    expect(ownerRes.body.data.status).toBe('Applied');
  });

  it('returns 400 for an invalid id', async () => {
    const res = await request(app)
      .get('/api/applications/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.errors).toContainEqual({ field: 'id', message: 'Invalid application id' });
  });

  it('returns 404 for a valid id that does not exist', async () => {
    const res = await request(app)
      .get('/api/applications/64b7f0c2a1b2c3d4e5f60718')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

describe('GET /api/applications/stats', () => {
  it('counts applications per status and lists deadlines in the next 7 days', async () => {
    await createApplication(token, { company: 'A', role: 'R', deadline: daysFromToday(0) });
    await createApplication(token, { company: 'B', role: 'R', deadline: daysFromToday(3) });
    await createApplication(token, {
      company: 'C',
      role: 'R',
      status: 'Interview',
      deadline: daysFromToday(7),
    });
    await createApplication(token, {
      company: 'D',
      role: 'R',
      status: 'Interview',
      deadline: daysFromToday(8), // too far away
    });
    await createApplication(token, {
      company: 'E',
      role: 'R',
      status: 'Rejected',
      deadline: daysFromToday(-1), // already passed
    });
    // Another user's data must not be counted.
    await createApplication(otherToken, { company: 'X', role: 'R', deadline: daysFromToday(1) });

    const res = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(5);
    expect(res.body.data.byStatus).toEqual({
      Applied: 2,
      Assessment: 0,
      Interview: 2,
      Offer: 0,
      Rejected: 1,
    });
    // Sorted by nearest deadline first.
    expect(res.body.data.upcomingDeadlines.map((a) => a.company)).toEqual(['A', 'B', 'C']);
  });

  it('returns zero counts for a user with no applications', async () => {
    const res = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.data).toEqual({
      total: 0,
      byStatus: { Applied: 0, Assessment: 0, Interview: 0, Offer: 0, Rejected: 0 },
      upcomingDeadlines: [],
    });
  });
});
