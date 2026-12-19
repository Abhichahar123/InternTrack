const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('./errorHandler');

// Protects a route: only requests with a valid "Authorization: Bearer <token>"
// header get through. On success the logged-in user is available as req.user.
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  let payload;
  try {
    // Throws if the signature is wrong, the token was tampered with, or it expired.
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Not authorized, token is invalid or expired');
  }

  // The token could belong to a user that was deleted after it was issued.
  const user = await User.findById(payload.id);
  if (!user) {
    throw new ApiError(401, 'Not authorized, user no longer exists');
  }

  req.user = user;
  next();
}

module.exports = protect;
