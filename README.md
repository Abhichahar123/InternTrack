# InternTrack – Job/Internship Application Tracker

Students apply to many companies through different portals and quickly lose track of
**where they applied, what stage each application is in, and when deadlines are**.
InternTrack is a small full-stack MERN app that keeps all of that in one place.

## Features

- **Accounts** – register and log in; passwords are hashed with bcrypt and sessions use JWTs.
- **Applications CRUD** – add, view, edit and delete job/internship applications
  (company, role, status, job link, applied date, deadline, notes).
  Every user can only see and change **their own** applications.
- **Filter & search** – filter by status (Applied, Assessment, Interview, Offer, Rejected)
  and search by company name.
- **Dashboard** – a count per status plus the applications whose deadline falls
  **today or in the next 7 days**, highlighted (red when due within 2 days).
- Validation on both client and server, clear error messages, loading / empty / error
  states, confirmation before delete, responsive layout.

## Tech stack

| Layer    | Technology                                                                  |
| -------- | --------------------------------------------------------------------------- |
| Frontend | React 19 (Vite), React Router, Axios, plain CSS                             |
| Backend  | Node.js, Express 5, Mongoose 9, jsonwebtoken, bcryptjs, express-validator, cors, dotenv, morgan |
| Database | MongoDB                                                                     |
| Testing  | Jest, Supertest, mongodb-memory-server                                      |

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser - React app (client/)"]
        Pages["Pages<br/>Login, Register, Dashboard,<br/>Applications, ApplicationForm"]
        Auth["AuthContext<br/>JWT in localStorage"]
        Axios["Axios instance<br/>adds Authorization header,<br/>logs out on 401"]
        Pages --> Auth
        Pages --> Axios
    end

    subgraph API["Express API (server/)"]
        Routes["Routes<br/>/api/auth, /api/applications"]
        MW["Middleware<br/>protect (JWT) + validate"]
        Ctrl["Controllers"]
        Models["Mongoose models<br/>User, Application"]
        Err["Central errorHandler<br/>+ 404 handler"]
        Routes --> MW --> Ctrl --> Models
        MW -. errors .-> Err
        Ctrl -. errors .-> Err
    end

    DB[("MongoDB")]

    Axios -- "HTTP + JSON" --> Routes
    Models --> DB
```

A protected request, step by step:

```mermaid
sequenceDiagram
    participant R as React page
    participant A as Axios
    participant E as Express route
    participant P as protect middleware
    participant C as Controller
    participant M as MongoDB

    R->>A: api.get('/applications?status=Interview')
    A->>E: GET /api/applications + "Authorization: Bearer <JWT>"
    E->>P: verify JWT, load user
    P->>C: req.user is set
    C->>M: find({ user: req.user._id, status: 'Interview' })
    M-->>C: matching documents
    C-->>R: 200 { success: true, data: [...] }
    Note over P,C: Any thrown error goes to errorHandler,<br/>which replies { success: false, message }
```

## Folder structure

```
InternTrack/
├── package.json              # root scripts: install:all, dev, build, test, start
├── scripts/
│   ├── dev.js                # starts API + React app together (npm run dev)
│   └── smoke-test.sh         # curl end-to-end check of a running API
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── app.js            # builds the Express app (used by server.js and tests)
│   │   ├── server.js         # loads .env, connects MongoDB, starts listening
│   │   ├── config/db.js
│   │   ├── models/           # User.js, Application.js
│   │   ├── controllers/      # authController.js, applicationController.js
│   │   ├── routes/           # authRoutes.js, applicationRoutes.js
│   │   ├── middleware/       # auth.js, validate.js, errorHandler.js
│   │   └── validators/       # authValidators.js, applicationValidators.js
│   └── tests/                # auth, applications, errorHandler tests + testDb helper
└── client/
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx          # mounts <App/> inside BrowserRouter + AuthProvider
        ├── App.jsx           # route table
        ├── index.css         # all styles
        ├── utils.js          # statuses, validation + date helpers
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/       # Navbar, ProtectedRoute, ApplicationCard,
        │                     # StatusBadge, Loader, ErrorMessage
        └── pages/            # Login, Register, Dashboard, Applications, ApplicationForm
```

## Setup and run

**Prerequisites:** Node.js 20 or newer (developed with Node 22), npm, and a MongoDB database
(a local MongoDB server or a free MongoDB Atlas cluster).

1. **Clone and install** (installs both `server/` and `client/`):

   ```bash
   git clone https://github.com/Abhichahar123/InternTrack.git
   ```

   ```bash
   cd InternTrack
   ```

   ```bash
   npm run install:all
   ```

   The server install also downloads a MongoDB binary once for the in-memory test database.

2. **Configure the server** – copy the example file and edit the values
   (on Windows use `copy` instead of `cp`):

   ```bash
   cp server/.env.example server/.env
   ```

   Set `MONGO_URI` to your database and `JWT_SECRET` to a long random string, for example:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Configure the client (optional)** – only needed if the API is not on
   `http://localhost:5000/api`:

   ```bash
   cp client/.env.example client/.env
   ```

4. **Run both apps** from the project root:

   ```bash
   npm run dev
   ```

   - React app: http://localhost:5173
   - API: http://localhost:5000/api/health

   Or run them in two terminals with `npm run dev:server` and `npm run dev:client`.

5. **Production build** of the frontend (output in `client/dist/`):

   ```bash
   npm run build
   ```

> If port 5000 is already taken (on macOS the AirPlay Receiver uses it), change `PORT` in
> `server/.env` and `VITE_API_URL` in `client/.env` to match.
>
> `Failed to start server: connect ECONNREFUSED 127.0.0.1:27017` means no MongoDB is running
> at the address in `MONGO_URI`. Start your local MongoDB, or set `MONGO_URI` to a MongoDB
> Atlas connection string.

## Environment variables

**server/.env**

| Variable         | Required | Example                                 | Purpose                                            |
| ---------------- | -------- | --------------------------------------- | -------------------------------------------------- |
| `MONGO_URI`      | yes      | `mongodb://127.0.0.1:27017/interntrack` | MongoDB connection string                          |
| `JWT_SECRET`     | yes      | long random string                      | Signs and verifies login tokens                    |
| `JWT_EXPIRES_IN` | no       | `7d` (default)                          | How long a token stays valid                       |
| `PORT`           | no       | `5000` (default)                        | API port                                           |
| `NODE_ENV`       | no       | `development` / `production`            | `production` hides error details; `development` adds stack traces to 500 responses |
| `CLIENT_URL`     | no       | `http://localhost:5173` (default)       | Origin allowed by CORS                             |

The server refuses to start, with a clear message, if `MONGO_URI` or `JWT_SECRET` is missing.

**client/.env**

| Variable       | Required | Example                     | Purpose                                  |
| -------------- | -------- | --------------------------- | ---------------------------------------- |
| `VITE_API_URL` | no       | `http://localhost:5000/api` | Base URL of the API (this is the default) |

## API

Base URL: `http://localhost:5000/api`. Protected routes need the header
`Authorization: Bearer <token>` (the token comes from register or login).

| Method | Endpoint                 | Auth | Description                                         | Success |
| ------ | ------------------------ | ---- | --------------------------------------------------- | ------- |
| GET    | `/health`                | –    | API status check                                    | 200     |
| POST   | `/auth/register`         | –    | Create account `{ name, email, password }`          | 201     |
| POST   | `/auth/login`            | –    | Log in `{ email, password }`                        | 200     |
| GET    | `/auth/me`               | yes  | The logged-in user                                  | 200     |
| GET    | `/applications`          | yes  | My applications, newest first. Optional `?status=Interview&search=goo` | 200 |
| POST   | `/applications`          | yes  | Create an application                               | 201     |
| GET    | `/applications/stats`    | yes  | `{ total, byStatus, upcomingDeadlines }`            | 200     |
| GET    | `/applications/:id`      | yes  | One of my applications                              | 200     |
| PUT    | `/applications/:id`      | yes  | Update any of the fields (partial update)           | 200     |
| DELETE | `/applications/:id`      | yes  | Delete one of my applications                       | 200     |

**Application body** (for POST/PUT):

```json
{
  "company": "Google",
  "role": "SWE Intern",
  "status": "Applied",
  "jobLink": "https://careers.google.com/jobs/123",
  "appliedDate": "2026-12-01",
  "deadline": "2026-12-20",
  "notes": "Referral from a senior"
}
```

Rules: `company` and `role` required (max 100 characters), `status` one of
Applied / Assessment / Interview / Offer / Rejected (default Applied), `jobLink` optional
http(s) URL, `appliedDate` defaults to now, `deadline` optional (send `null` to clear it),
`notes` max 500 characters. Any other field (for example `user`) is ignored.

**Response format**

```json
{ "success": true, "data": { } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "company", "message": "Company is required" }] }
```

| Status | When                                                                        |
| ------ | --------------------------------------------------------------------------- |
| 400    | Validation failed, invalid application id, malformed JSON                   |
| 401    | Missing / invalid / expired token, or wrong email or password               |
| 404    | Unknown route, or an application that does not exist **or belongs to someone else** |
| 409    | Email already registered                                                    |
| 500    | Unexpected error (no details or stack trace when `NODE_ENV=production`)     |

## Screenshots

_Placeholders – add real screenshots to `docs/screenshots/` and replace each line below with
`![Page name](docs/screenshots/file-name.png)`._

| Page                                  | Screenshot                                         |
| ------------------------------------- | -------------------------------------------------- |
| Login                                 | _placeholder: `docs/screenshots/login.png`_        |
| Register                              | _placeholder: `docs/screenshots/register.png`_     |
| Dashboard (stats + upcoming deadlines) | _placeholder: `docs/screenshots/dashboard.png`_   |
| Applications list (filter + search)   | _placeholder: `docs/screenshots/applications.png`_ |
| Add / edit form with validation       | _placeholder: `docs/screenshots/form.png`_         |
| Mobile view                           | _placeholder: `docs/screenshots/mobile.png`_       |

## Testing

### How to run

```bash
npm test
```

(the same as `cd server && npm test`). The tests start a throwaway in-memory MongoDB
(mongodb-memory-server), so no database or `.env` file is needed.

The test script runs Jest with Node's `--experimental-vm-modules` flag. The MongoDB driver
used by Mongoose 9 loads Node's `os` module with a dynamic `import()`, which Jest's sandbox
only supports with that flag; without it every database connection fails with
`Missing required sub-document 'driver' in the client metadata document`. Because of the
flag, Node prints one `ExperimentalWarning: VM Modules is an experimental feature` line –
that is expected.

### What is covered (33 tests in 3 files)

- **auth.test.js** – health check; register success (password hashed, never returned);
  duplicate email → 409 (case-insensitive); invalid register data → 400; login success;
  wrong password → 401; unknown email → 401 with the same message; `/auth/me` with a valid
  token, with no token (401) and with an invalid token (401); unknown route → 404.
- **applications.test.js** – no token → 401; create success with defaults; a `user` field in
  the body is ignored; missing company → 400; invalid jobLink → 400; invalid status and
  notes over 500 characters → 400; list returns only my applications; status filter;
  case-insensitive company search; status + search combined; unknown status filter → 400;
  get / update / delete my application; invalid update → 400; another user's application →
  404 on GET, PUT and DELETE (and stays unchanged); invalid id → 400; unknown id → 404;
  stats counts per status and the 7-day deadline window (today and day 7 included, day 8 and
  yesterday excluded, other users not counted); stats for a user with no applications.
- **errorHandler.test.js** – a 500 in `production` returns only "Internal server error";
  in `development` it includes the stack trace.

### Results

Latest run (Node 22, Linux, MongoDB 8.3):

```
Test Suites: 3 passed, 3 total
Tests:       33 passed, 33 total
Snapshots:   0 total
Time:        5.686 s
```

### API smoke test with curl

With the API running (`npm run dev:server`), this walks through every endpoint and error case
against the real database (needs bash, curl and jq; on Windows use Git Bash):

```bash
bash scripts/smoke-test.sh
```

Latest run against a local MongoDB: `RESULT: 37 passed, 0 failed`
(register → login → me → create → list → filter → search → get → update → stats → delete,
plus 400 / 401 / 404 / 409 error cases and malformed JSON).

## Known limitations

- **Token storage** – the JWT is kept in `localStorage`, which is simple but readable by any
  script on the page if the site ever had an XSS bug. An httpOnly cookie would be safer.
- **No token refresh or server-side logout** – a token is valid until it expires (default 7
  days); logging out only deletes it from the browser.
- **No rate limiting or security headers** – login attempts are not throttled (adding
  libraries such as `express-rate-limit`/`helmet` was out of scope).
- **No pagination** – the list endpoint returns all of a user's applications at once.
- **Time zones** – dates from the form are stored as midnight UTC, and the server decides
  "today + next 7 days" in UTC. Near midnight, users far from UTC may see a deadline enter or
  leave the upcoming list a few hours early or late.
- **Upcoming deadlines include every status** – a Rejected application with a deadline this
  week is still listed (exactly as the requirement describes).
- **Search** covers the company name only.
- **Dev-only audit warnings** – `npm audit` reports 18 moderate issues in Jest's own
  dependency tree (test tooling only, not shipped). The production dependencies of the server
  and all client dependencies report 0 vulnerabilities.

## Code0 Usage

| Activity | What I asked | What Code0 suggested | What I verified/changed | Outcome |
| -------- | ------------ | -------------------- | ----------------------- | ------- |
|          |              |                      |                         |         |
|          |              |                      |                         |         |
|          |              |                      |                         |         |
|          |              |                      |                         |         |
|          |              |                      |                         |         |
