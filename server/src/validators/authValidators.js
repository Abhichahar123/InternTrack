const { body } = require('express-validator');

// Rules for POST /api/auth/register (they mirror the User model).
const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .bail() // stop checking this field once one rule fails
    .isEmail()
    .withMessage('Please provide a valid email')
    .toLowerCase(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be text')
    .bail()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
];

// Rules for POST /api/auth/login.
const loginRules = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email')
    .toLowerCase(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be text'),
];

module.exports = { registerRules, loginRules };
