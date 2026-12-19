// Central error handling for the whole API.
// Every error ends up in `errorHandler`, so all error responses share one shape:
//   { success: false, message, errors? }

// A small custom error so controllers/middleware can say "fail with this HTTP status".
// Usage: throw new ApiError(404, 'Application not found');
class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional list of { field, message }
  }
}

// Runs when no route matched the request (must be registered after all routes).
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express knows this is an error handler because it takes 4 arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors;

  if (err instanceof ApiError) {
    // Errors we created on purpose (validation, auth, not found, duplicate...)
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation failed (backup for the express-validator rules)
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    // A value could not be converted, e.g. an invalid ObjectId in a query
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    // MongoDB unique index violation, e.g. the same email registered twice
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    message = `${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    // The request body was not valid JSON
    statusCode = 400;
    message = 'Request body contains invalid JSON';
  } else if (err.status >= 400 && err.status < 500) {
    // Other client errors raised by Express itself (e.g. payload too large)
    statusCode = err.status;
    message = err.message;
  }

  // Unexpected errors are logged on the server, never shown in detail to the client.
  if (statusCode === 500) {
    console.error(err);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;

  // Stack traces help while developing, but must never leak in production.
  if (statusCode === 500 && process.env.NODE_ENV === 'development') {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { ApiError, notFound, errorHandler };
