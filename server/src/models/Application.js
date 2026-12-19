const mongoose = require('mongoose');

// The only allowed values for `status` (also used by validators and the stats endpoint).
const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

// jobLink is optional, but if present it must be an http(s) URL.
function isValidUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

const applicationSchema = new mongoose.Schema(
  {
    // Owner of this application - every query filters by it.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // makes "find all applications of this user" fast
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company cannot exceed 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role cannot exceed 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Applied',
    },
    jobLink: {
      type: String,
      trim: true,
      validate: { validator: isValidUrl, message: 'Job link must be a valid URL' },
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STATUSES };
