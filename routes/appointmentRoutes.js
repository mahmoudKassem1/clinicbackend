const express = require('express');
const {
    bookAppointment,
    getAllAppointments,
    getDoctorAppointments,
    getMyAppointments,
    updateAppointment
} = require('../controllers/appointmentController');

const router = express.Router();

const { protect, restrictTo } = require('../controllers/authController');

router
    .route('/')
    .post(protect, restrictTo('patient', 'management'), bookAppointment);

router
    .route('/all')
    .get(protect, restrictTo('management'), getAllAppointments);

router
    .route('/doctor-daily')
    .get(protect, restrictTo('doctor'), getDoctorAppointments);

router
    .route('/my-appointments')
    .get(protect, restrictTo('patient'), getMyAppointments);

router
    .route('/:id')
    .patch(protect, restrictTo('doctor', 'management'), updateAppointment);

module.exports = router;
