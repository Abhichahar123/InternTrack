const { validationResult } = require('express-validator');
const { ApiError } = require('./errorHandler');

// Runs after a list of express-validator rules.
// If any rule failed, stop here and send a 400 with every problem found.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({ field: err.path, message: err.msg }));
  return next(new ApiError(400, 'Validation failed', errors));
}

module.exports = validate;
