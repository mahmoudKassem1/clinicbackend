const Appointment = require('../models/Appointment');
const User = require('../models/User');
const AppError = require('../utils/appError');

// @desc    Book an appointment
// @route   POST /api/appointments
// @access  Private (Patient, Management)
exports.bookAppointment = async (req, res, next) => {
    try {
        let { patientId, doctorId, date, type, price } = req.body;

        if (req.user.role === 'patient') {
            patientId = req.user.id;
        } else if (req.user.role === 'management' && !patientId) {
            return next(new AppError('Management must provide a patientId', 400));
        }

        if (req.user.role === 'patient') {
            price = 500; // Default price, patient cannot set it
        }

        const existingAppointment = await Appointment.findOne({ doctorId, date });
        if (existingAppointment) {
            return next(new AppError('Doctor is already booked at this time', 400));
        }

        const appointment = await Appointment.create({
            patientId,
            doctorId,
            date,
            type,
            price,
            createdBy: req.user.id
        });

        res.status(201).json({ success: true, data: appointment });
    } catch (err) {
        next(err);
    }
};

// @desc    Update an appointment's status, price, or medical record
// @route   PATCH /api/appointments/:id
// @access  Private (Doctor, Management)
exports.updateAppointment = async (req, res, next) => {
    try {
        const { status, price, medicalRecord, adminNote } = req.body;
        
        // Find the appointment first to perform security checks
        let appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return next(new AppError('No appointment found with that ID', 404));
        }

        // IDOR Check: Doctors can only update their own appointments.
        if (req.user.role === 'doctor' && appointment.doctorId.toString() !== req.user.id) {
            return next(new AppError('You are not authorized to update this appointment', 403));
        }

        // Prepare the updates object
        const updates = {};
        if (status) updates.status = status;
        if (medicalRecord) updates.medicalRecord = medicalRecord;
        if (adminNote) updates.adminNote = adminNote;

        // SECURITY: Only allow 'doctor' or 'management' to update the price
        if (price !== undefined) {
            if (req.user.role === 'doctor' || req.user.role === 'management') {
                updates.price = price;
            } else {
                // If a patient somehow hits this endpoint, explicitly deny price changes.
                return next(new AppError('You are not authorized to update the price', 403));
            }
        }

        // Perform the update
        const updatedAppointment = await Appointment.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        res.status(200).json({ success: true, data: updatedAppointment });
    } catch (err) {
        next(err);
    }
};


// @desc    Get all appointments (for management)
// @route   GET /api/appointments/all
// @access  Private (Management)
exports.getAllAppointments = async (req, res, next) => {
    try {
        const appointments = await Appointment.find()
            .populate('patientId', 'username phone')
            .populate('doctorId', 'username');
        res.status(200).json({ success: true, count: appointments.length, data: appointments });
    } catch (err) {
        next(err);
    }
};

// @desc    Get a doctor's daily appointments
// @route   GET /api/appointments/doctor-daily
// @access  Private (Doctor)
exports.getDoctorAppointments = async (req, res, next) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const appointments = await Appointment.find({
            doctorId: req.user.id,
            date: { $gte: today, $lt: tomorrow }
        }).populate('patientId', 'username phone');
        
        res.status(200).json({ success: true, data: appointments });
    } catch (err) {
        next(err);
    }
};

// @desc    Get a patient's own appointments
// @route   GET /api/appointments/my-appointments
// @access  Private (Patient)
exports.getMyAppointments = async (req, res, next) => {
    try {
        const appointments = await Appointment.find({ patientId: req.user.id })
            .populate('doctorId', 'username');
        res.status(200).json({ success: true, data: appointments });
    } catch (err) {
        next(err);
    }
};

// @desc    Patient cancels their own appointment
// @route   PATCH /api/patient/appointments/:id/cancel
// @access  Private (Patient)
exports.cancelMyAppointment = async (req, res, next) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return next(new AppError('No appointment found with that ID', 404));
        }

        if (appointment.patientId.toString() !== req.user.id) {
            return next(new AppError('You are not authorized to cancel this appointment', 401));
        }
        
        if (new Date(appointment.date) < new Date()) {
            return next(new AppError('Cannot cancel a past appointment', 400));
        }
        if (appointment.status === 'cancelled') {
             return next(new AppError('Appointment is already cancelled', 400));
        }

        appointment.status = 'cancelled';
        await appointment.save();

        res.status(200).json({ success: true, data: appointment });
    } catch (err) {
        next(err);
    }
};
