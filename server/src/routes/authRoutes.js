const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { registerRules, loginRules } = require('../validators/authValidators');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');

const router = express.Router();

// Each route runs its middleware left to right: rules -> validate -> controller.
// Express 5 forwards errors thrown in async handlers to the error handler automatically.
router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', protect, getMe);

module.exports = router;
