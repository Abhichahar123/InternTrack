const express = require('express');
const {
  getApplications,
  createApplication,
  getStats,
  getApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');
const {
  createApplicationRules,
  updateApplicationRules,
  idParamRules,
  listQueryRules,
} = require('../validators/applicationValidators');
const validate = require('../middleware/validate');
const protect = require('../middleware/auth');

const router = express.Router();

// Every route in this file requires a logged-in user.
router.use(protect);

router.get('/', listQueryRules, validate, getApplications);
router.post('/', createApplicationRules, validate, createApplication);

// '/stats' must be declared BEFORE '/:id', otherwise Express would treat
// the word "stats" as an application id.
router.get('/stats', getStats);

router.get('/:id', idParamRules, validate, getApplication);
router.put('/:id', updateApplicationRules, validate, updateApplication);
router.delete('/:id', idParamRules, validate, deleteApplication);

module.exports = router;
