const { body, param, query } = require('express-validator');
const { STATUSES } = require('../models/Application');

const statusMessage = `Status must be one of: ${STATUSES.join(', ')}`;

// The :id in the URL must look like a MongoDB ObjectId, otherwise respond 400.
const idRule = param('id').isMongoId().withMessage('Invalid application id');

// Fields that are optional on both create and update.
// optional({ values: 'falsy' }) also accepts "" or null, so a user can clear the field.
const optionalFieldRules = [
  body('status').optional().isIn(STATUSES).withMessage(statusMessage),
  body('jobLink')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Job link must be a valid URL starting with http:// or https://'),
  body('appliedDate').optional().isISO8601().withMessage('Applied date must be a valid date'),
  body('deadline')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Deadline must be a valid date'),
  body('notes')
    .optional()
    .isString()
    .withMessage('Notes must be text')
    .bail()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

// POST /api/applications - company and role are required.
const createApplicationRules = [
  body('company')
    .trim()
    .notEmpty()
    .withMessage('Company is required')
    .isLength({ max: 100 })
    .withMessage('Company cannot exceed 100 characters'),
  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isLength({ max: 100 })
    .withMessage('Role cannot exceed 100 characters'),
  ...optionalFieldRules,
];

// PUT /api/applications/:id - every field is optional, but whatever is sent must be valid.
const updateApplicationRules = [
  idRule,
  body('company')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Company cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Company cannot exceed 100 characters'),
  body('role')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Role cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Role cannot exceed 100 characters'),
  ...optionalFieldRules,
];

// GET/DELETE /api/applications/:id
const idParamRules = [idRule];

// GET /api/applications?status=...&search=...  (an empty ?status= means "all")
const listQueryRules = [
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage(statusMessage),
  query('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Search cannot exceed 100 characters'),
];

module.exports = {
  createApplicationRules,
  updateApplicationRules,
  idParamRules,
  listQueryRules,
};
