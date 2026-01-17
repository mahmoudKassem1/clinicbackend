const express = require('express');
const router = express.Router();
const { enterpriseSignup, login, protect, restrictTo } = require('../controllers/authController');
const { getDoctorStats } = require('../controllers/financeController');
const { createPatient, getPatientHistory, searchPatients } = require('../controllers/userController');

// Auth Routes
router.post('/signup', enterpriseSignup);
router.post('/login', login);

// Finance Routes
router.get('/finance-stats', protect, restrictTo('doctor', 'management'), getDoctorStats);

// Patient Management Routes (for Doctor and Management roles)
router.post('/patients', protect, restrictTo('management'), createPatient);
router.get('/patients/search', protect, restrictTo('doctor', 'management'), searchPatients);
router.get('/patients/:id', protect, restrictTo('doctor', 'management'), getPatientHistory);

module.exports = router;
