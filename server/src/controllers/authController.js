const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

// A JWT is a signed string holding the user's id. The client sends it back on
// every request; we can verify the signature without storing sessions.
function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/register
async function register(req, res) {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  // The password is hashed by the pre-save hook in the User model.
  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    data: { user, token: createToken(user._id) },
  });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  // The password field is hidden by default, so ask for it explicitly here.
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password" so attackers
  // cannot find out which emails are registered.
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({
    success: true,
    data: { user, token: createToken(user._id) },
  });
}

// GET /api/auth/me  (protected - req.user was set by the auth middleware)
async function getMe(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

module.exports = { register, login, getMe };
