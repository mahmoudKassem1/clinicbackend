const User = require('../models/User');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/appError');

// @desc    Create a new patient (by Management)
// @route   POST /api/enterprise/patients
// @access  Private (Management)
exports.createPatient = async (req, res, next) => {
    try {
        const { username, phone, password, language } = req.body;

        // Management creates a patient, role is hardcoded
        const user = await User.create({
            username,
            phone,
            password: password || '123456', // Set default password if not provided
            language: language || 'en',
            role: 'patient'
        });

        // Do not send back a token. This is an admin action, not a login.
        res.status(201).json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
};

// @desc    Get a specific patient's history (by Doctor/Management)
// @route   GET /api/enterprise/patients/:id
// @access  Private (Doctor, Management)
exports.getPatientHistory = async (req, res, next) => {
    try {
        const patientId = req.params.id;

        const patient = await User.findById(patientId).select('-password');
        if (!patient || patient.role !== 'patient') {
            return next(new AppError('No patient found with that ID', 404));
        }

        const appointments = await Appointment.find({ patientId })
            .populate({ path: 'doctorId', select: 'username' })
            .sort('-date');
        
        res.status(200).json({
            success: true,
            data: {
                patient,
                history: appointments
            }
        });

    } catch (err) {
        next(err);
    }
};

// @desc    Search for patients by name or phone (by Doctor/Management)
// @route   GET /api/enterprise/patients/search
// @access  Private (Doctor, Management)
exports.searchPatients = async (req, res, next) => {
    try {
        const { query } = req.query;

        if (!query) {
            return next(new AppError('Please provide a search query', 400));
        }

        const users = await User.find({
            role: 'patient',
            $or: [
                { username: { $regex: query, $options: 'i' } },
                { phone: { $regex: query, $options: 'i' } }
            ]
        }).select('username phone _id');

        res.status(200).json({ success: true, data: users });
    } catch (err) {
        next(err);
    }
};