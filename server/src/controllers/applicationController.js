const { Application, STATUSES } = require('../models/Application');
const { ApiError } = require('../middleware/errorHandler');

// Fields a user is allowed to set. Anything else in req.body (for example
// `user`) is ignored, so nobody can assign an application to another account.
const EDITABLE_FIELDS = [
  'company',
  'role',
  'status',
  'jobLink',
  'appliedDate',
  'deadline',
  'notes',
];

function pickEditableFields(body) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  return data;
}

// Escape regex special characters so a search like "C++" is treated as plain text.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Find an application by id that belongs to this user.
// "Does not exist" and "belongs to someone else" both give 404, so users
// cannot discover other people's application ids.
async function findOwnApplication(id, userId) {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }
  return application;
}

// GET /api/applications?status=Interview&search=goo
async function getApplications(req, res) {
  const { status, search } = req.query;
  const filter = { user: req.user._id }; // always limited to the logged-in user

  if (typeof status === 'string' && status) {
    filter.status = status;
  }
  if (typeof search === 'string' && search.trim()) {
    // Case-insensitive "company name contains <search>"
    filter.company = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const applications = await Application.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: applications });
}

// POST /api/applications
async function createApplication(req, res) {
  const data = pickEditableFields(req.body);
  const application = await Application.create({ ...data, user: req.user._id });
  res.status(201).json({ success: true, data: application });
}

// GET /api/applications/stats
async function getStats(req, res) {
  const userId = req.user._id;

  // Let MongoDB count per status, e.g. [{ _id: 'Applied', count: 3 }, ...]
  const groups = await Application.aggregate([
    { $match: { user: userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Start every status at 0 so statuses without applications still show up.
  const byStatus = {};
  STATUSES.forEach((status) => {
    byStatus[status] = 0;
  });
  groups.forEach((group) => {
    byStatus[group._id] = group.count;
  });
  const total = groups.reduce((sum, group) => sum + group.count, 0);

  // Upcoming deadlines = today plus the next 7 days.
  // Dates from the form are stored as midnight UTC, so we compare whole UTC days:
  // from the start of today (inclusive) to the start of day 8 (exclusive).
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const endOfWindow = new Date(startOfToday);
  endOfWindow.setUTCDate(endOfWindow.getUTCDate() + 8);

  const upcomingDeadlines = await Application.find({
    user: userId,
    deadline: { $gte: startOfToday, $lt: endOfWindow },
  }).sort({ deadline: 1 });

  res.json({ success: true, data: { total, byStatus, upcomingDeadlines } });
}

// GET /api/applications/:id
async function getApplication(req, res) {
  const application = await findOwnApplication(req.params.id, req.user._id);
  res.json({ success: true, data: application });
}

// PUT /api/applications/:id
async function updateApplication(req, res) {
  const application = await findOwnApplication(req.params.id, req.user._id);
  application.set(pickEditableFields(req.body));
  await application.save(); // save() runs the schema validators again
  res.json({ success: true, data: application });
}

// DELETE /api/applications/:id
async function deleteApplication(req, res) {
  const application = await findOwnApplication(req.params.id, req.user._id);
  await application.deleteOne();
  res.json({ success: true, data: { id: application._id } });
}

module.exports = {
  getApplications,
  createApplication,
  getStats,
  getApplication,
  updateApplication,
  deleteApplication,
};
