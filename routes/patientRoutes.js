const express = require('express');
const router = express.Router();
const { patientSignup, login, protect, restrictTo } = require('../controllers/authController');
const { cancelMyAppointment } = require('../controllers/appointmentController');

// Auth
router.post('/signup', patientSignup);
router.post('/login', login);

// Appointments
router.patch('/appointments/:id/cancel', protect, restrictTo('patient'), cancelMyAppointment);


// @desc    Get all patients (Example Route)
// @route   GET /api/patient
// @access  Public
router.get('/', (req, res, next) => {
    res.status(200).json({ success: true, msg: 'Show all patients' });
});

module.exports = router;