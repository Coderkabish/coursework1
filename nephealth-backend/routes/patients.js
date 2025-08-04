const express = require('express');
const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Patient, User, MedicalRecord } = require('../models');
const { auth, authorize, auditLog } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const validatePatient = [
  body('firstName').isLength({ min: 2, max: 50 }).trim().escape(),
  body('lastName').isLength({ min: 2, max: 50 }).trim().escape(),
  body('email').isEmail().normalizeEmail(),
  body('phone').isLength({ min: 10, max: 15 }),
  body('dateOfBirth').isISO8601().toDate(),
  body('gender').isIn(['male', 'female', 'other']),
  body('address').optional().trim(),
  body('emergencyContact').optional().trim(),
  body('bloodType').optional().isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('allergies').optional().trim(),
  body('medicalHistory').optional().trim(),
];

// Create patient
router.post('/', auth, authorize('doctor', 'receptionist', 'admin'), validatePatient, auditLog('CREATE_PATIENT', 'patient'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const patientData = req.body;
    
    // If user is a doctor, assign them as the patient's doctor
    if (req.user.role === 'doctor') {
      patientData.doctorId = req.user.id;
    }

    const patient = await Patient.create(patientData);

    res.status(201).json({
      message: 'Patient created successfully',
      patient
    });
  } catch (error) {
    console.error('Create patient error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'Patient with this email already exists' });
    }
    res.status(500).json({ error: 'Failed to create patient' });
  }
});

// Get all patients
router.get('/', auth, authorize('doctor', 'receptionist', 'admin'), auditLog('VIEW_PATIENTS'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search, doctorId } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    
    // If user is a doctor, only show their patients
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    } else if (doctorId) {
      whereClause.doctorId = doctorId;
    }

    if (search) {
      whereClause[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { patientId: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const patients = await Patient.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      patients: patients.rows,
      pagination: {
        total: patients.count,
        page: parseInt(page),
        pages: Math.ceil(patients.count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get patients error:', error);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// Get patient by ID
router.get('/:id', auth, authorize('doctor', 'receptionist', 'admin'), auditLog('VIEW_PATIENT', 'patient'), async (req, res) => {
  try {
    const whereClause = { id: req.params.id };
    
    // If user is a doctor, only show their patients
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    }

    const patient = await Patient.findOne({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ]
    });

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({ patient });
  } catch (error) {
    console.error('Get patient error:', error);
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

// Update patient
router.put('/:id', auth, authorize('doctor', 'receptionist', 'admin'), validatePatient, auditLog('UPDATE_PATIENT', 'patient'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const whereClause = { id: req.params.id };
    
    // If user is a doctor, only allow updating their patients
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    }

    const patient = await Patient.findOne({ where: whereClause });
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    await patient.update(req.body);

    const updatedPatient = await Patient.findByPk(patient.id, {
      include: [
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ]
    });

    res.json({
      message: 'Patient updated successfully',
      patient: updatedPatient
    });
  } catch (error) {
    console.error('Update patient error:', error);
    res.status(500).json({ error: 'Failed to update patient' });
  }
});

// Delete patient (soft delete)
router.delete('/:id', auth, authorize('admin'), auditLog('DELETE_PATIENT', 'patient'), async (req, res) => {
  try {
    const patient = await Patient.findByPk(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    await patient.destroy(); // Soft delete due to paranoid: true

    res.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Delete patient error:', error);
    res.status(500).json({ error: 'Failed to delete patient' });
  }
});

// Get patient's medical records
router.get('/:id/medical-records', auth, authorize('doctor', 'receptionist', 'admin'), auditLog('VIEW_PATIENT_MEDICAL_RECORDS', 'patient'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // Check if patient exists and user has access
    const whereClause = { id: req.params.id };
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    }

    const patient = await Patient.findOne({ where: whereClause });
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const records = await MedicalRecord.findAndCountAll({
      where: { patientId: req.params.id },
      include: [
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['visitDate', 'DESC']]
    });

    res.json({
      records: records.rows,
      pagination: {
        total: records.count,
        page: parseInt(page),
        pages: Math.ceil(records.count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get patient medical records error:', error);
    res.status(500).json({ error: 'Failed to fetch medical records' });
  }
});

// Assign doctor to patient
router.patch('/:id/assign-doctor', auth, authorize('admin', 'receptionist'), [
  body('doctorId').isUUID()
], auditLog('ASSIGN_DOCTOR_TO_PATIENT', 'patient'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { doctorId } = req.body;

    // Verify doctor exists and is active
    const doctor = await User.findOne({
      where: {
        id: doctorId,
        role: 'doctor',
        isActive: true
      }
    });

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found or inactive' });
    }

    const patient = await Patient.findByPk(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    await patient.update({ doctorId });

    res.json({ message: 'Doctor assigned to patient successfully' });
  } catch (error) {
    console.error('Assign doctor error:', error);
    res.status(500).json({ error: 'Failed to assign doctor' });
  }
});

module.exports = router;
