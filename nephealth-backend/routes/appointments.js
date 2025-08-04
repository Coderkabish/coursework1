const express = require('express');
const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { Appointment, Patient, User, DoctorAvailability } = require('../models');
const { auth, authorize, auditLog } = require('../middleware/auth');

const router = express.Router();

// Validation rules
const validateAppointment = [
  body('patientId').isUUID(),
  body('doctorId').isUUID(),
  body('appointmentDate').isISO8601().toDate(),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  body('duration').optional().isInt({ min: 15, max: 180 }),
  body('type').optional().isIn(['consultation', 'follow-up', 'checkup', 'emergency']),
  body('reason').optional().trim(),
];

// Create appointment
router.post('/', auth, authorize('doctor', 'receptionist', 'patient', 'admin'), validateAppointment, auditLog('CREATE_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId, doctorId, appointmentDate, appointmentTime, duration, type, reason } = req.body;

    // Verify patient exists
    const patient = await Patient.findByPk(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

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

    // Check for scheduling conflicts
    const appointmentDateTime = new Date(`${appointmentDate} ${appointmentTime}`);
    const appointmentEndTime = new Date(appointmentDateTime.getTime() + (duration || 30) * 60000);

    const conflictingAppointment = await Appointment.findOne({
      where: {
        doctorId,
        appointmentDate,
        status: { [Op.notIn]: ['cancelled', 'completed'] },
        [Op.or]: [
          {
            appointmentTime: {
              [Op.between]: [appointmentTime, appointmentEndTime.toTimeString().slice(0, 5)]
            }
          }
        ]
      }
    });

    if (conflictingAppointment) {
      return res.status(409).json({ error: 'Doctor is not available at this time' });
    }

    // If patient is creating appointment, they can only book for themselves
    if (req.user.role === 'patient') {
      // Check if user is the patient (assuming patients have user accounts)
      const userPatient = await Patient.findOne({ where: { email: req.user.email } });
      if (!userPatient || userPatient.id !== patientId) {
        return res.status(403).json({ error: 'You can only book appointments for yourself' });
      }
    }

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      duration: duration || 30,
      type: type || 'consultation',
      reason,
      status: req.user.role === 'patient' ? 'pending' : 'confirmed'
    });

    const appointmentWithDetails = await Appointment.findByPk(appointment.id, {
      include: [
        {
          model: Patient,
          as: 'patient',
          attributes: ['id', 'patientId', 'firstName', 'lastName', 'email', 'phone']
        },
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ]
    });

    res.status(201).json({
      message: 'Appointment created successfully',
      appointment: appointmentWithDetails
    });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

// Get appointments
router.get('/', auth, auditLog('VIEW_APPOINTMENTS'), async (req, res) => {
  try {
    const { page = 1, limit = 10, status, doctorId, patientId, date, upcoming } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};

    // Role-based filtering
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    } else if (req.user.role === 'patient') {
      // Find patient record for this user
      const patient = await Patient.findOne({ where: { email: req.user.email } });
      if (patient) {
        whereClause.patientId = patient.id;
      }
    }

    // Apply query filters
    if (status) whereClause.status = status;
    if (doctorId && req.user.role !== 'doctor') whereClause.doctorId = doctorId;
    if (patientId && req.user.role !== 'patient') whereClause.patientId = patientId;
    if (date) whereClause.appointmentDate = date;
    
    if (upcoming === 'true') {
      whereClause.appointmentDate = { [Op.gte]: new Date().toISOString().split('T')[0] };
      whereClause.status = { [Op.notIn]: ['cancelled', 'completed'] };
    }

    const appointments = await Appointment.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Patient,
          as: 'patient',
          attributes: ['id', 'patientId', 'firstName', 'lastName', 'email', 'phone']
        },
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['appointmentDate', 'ASC'], ['appointmentTime', 'ASC']]
    });

    res.json({
      appointments: appointments.rows,
      pagination: {
        total: appointments.count,
        page: parseInt(page),
        pages: Math.ceil(appointments.count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// Get appointment by ID
router.get('/:id', auth, auditLog('VIEW_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const whereClause = { id: req.params.id };

    // Role-based access control
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    } else if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ where: { email: req.user.email } });
      if (patient) {
        whereClause.patientId = patient.id;
      }
    }

    const appointment = await Appointment.findOne({
      where: whereClause,
      include: [
        {
          model: Patient,
          as: 'patient',
          attributes: ['id', 'patientId', 'firstName', 'lastName', 'email', 'phone']
        },
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ]
    });

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ appointment });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Failed to fetch appointment' });
  }
});

// Update appointment
router.put('/:id', auth, authorize('doctor', 'receptionist', 'admin'), [
  body('appointmentDate').optional().isISO8601().toDate(),
  body('appointmentTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  body('duration').optional().isInt({ min: 15, max: 180 }),
  body('type').optional().isIn(['consultation', 'follow-up', 'checkup', 'emergency']),
  body('reason').optional().trim(),
  body('notes').optional().trim(),
], auditLog('UPDATE_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const whereClause = { id: req.params.id };
    
    // If user is a doctor, only allow updating their appointments
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    }

    const appointment = await Appointment.findOne({ where: whereClause });
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Check for scheduling conflicts if date/time is being changed
    const { appointmentDate, appointmentTime, duration } = req.body;
    if (appointmentDate || appointmentTime) {
      const newDate = appointmentDate || appointment.appointmentDate;
      const newTime = appointmentTime || appointment.appointmentTime;
      const newDuration = duration || appointment.duration;

      const conflictingAppointment = await Appointment.findOne({
        where: {
          id: { [Op.ne]: appointment.id },
          doctorId: appointment.doctorId,
          appointmentDate: newDate,
          appointmentTime: newTime,
          status: { [Op.notIn]: ['cancelled', 'completed'] }
        }
      });

      if (conflictingAppointment) {
        return res.status(409).json({ error: 'Doctor is not available at this time' });
      }
    }

    await appointment.update(req.body);

    const updatedAppointment = await Appointment.findByPk(appointment.id, {
      include: [
        {
          model: Patient,
          as: 'patient',
          attributes: ['id', 'patientId', 'firstName', 'lastName', 'email', 'phone']
        },
        {
          model: User,
          as: 'doctor',
          attributes: ['id', 'firstName', 'lastName', 'specialization']
        }
      ]
    });

    res.json({
      message: 'Appointment updated successfully',
      appointment: updatedAppointment
    });
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

// Confirm appointment
router.patch('/:id/confirm', auth, authorize('doctor', 'receptionist', 'admin'), auditLog('CONFIRM_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const whereClause = { id: req.params.id };
    
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    }

    const appointment = await Appointment.findOne({ where: whereClause });
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (appointment.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending appointments can be confirmed' });
    }

    await appointment.update({ status: 'confirmed' });

    res.json({ message: 'Appointment confirmed successfully' });
  } catch (error) {
    console.error('Confirm appointment error:', error);
    res.status(500).json({ error: 'Failed to confirm appointment' });
  }
});

// Cancel appointment
router.patch('/:id/cancel', auth, [
  body('cancellationReason').optional().trim()
], auditLog('CANCEL_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const whereClause = { id: req.params.id };
    
    // Role-based access control
    if (req.user.role === 'doctor') {
      whereClause.doctorId = req.user.id;
    } else if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ where: { email: req.user.email } });
      if (patient) {
        whereClause.patientId = patient.id;
      }
    }

    const appointment = await Appointment.findOne({ where: whereClause });
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (['cancelled', 'completed'].includes(appointment.status)) {
      return res.status(400).json({ error: 'Appointment cannot be cancelled' });
    }

    await appointment.update({
      status: 'cancelled',
      cancelledAt: new Date(),
      cancelledBy: req.user.id,
      cancellationReason: req.body.cancellationReason
    });

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

// Complete appointment
router.patch('/:id/complete', auth, authorize('doctor'), auditLog('COMPLETE_APPOINTMENT', 'appointment'), async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      where: {
        id: req.params.id,
        doctorId: req.user.id
      }
    });

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (appointment.status !== 'confirmed') {
      return res.status(400).json({ error: 'Only confirmed appointments can be completed' });
    }

    await appointment.update({ status: 'completed' });

    res.json({ message: 'Appointment completed successfully' });
  } catch (error) {
    console.error('Complete appointment error:', error);
    res.status(500).json({ error: 'Failed to complete appointment' });
  }
});

// Get available time slots for a doctor on a specific date
router.get('/availability/:doctorId/:date', auth, async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    const { duration = 30 } = req.query;

    // Verify doctor exists
    const doctor = await User.findOne({
      where: {
        id: doctorId,
        role: 'doctor',
        isActive: true
      }
    });

    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    // Get day of week from date
    const appointmentDate = new Date(date);
    const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayOfWeek = daysOfWeek[appointmentDate.getDay()];

    // Get doctor's availability for this day
    const availability = await DoctorAvailability.findOne({
      where: {
        doctorId,
        dayOfWeek,
        isAvailable: true
      }
    });

    if (!availability) {
      return res.json({ 
        availableSlots: [],
        message: `Dr. ${doctor.firstName} ${doctor.lastName} is not available on ${dayOfWeek}s`
      });
    }

    // Get existing appointments for the date
    const existingAppointments = await Appointment.findAll({
      where: {
        doctorId,
        appointmentDate: date,
        status: { [Op.notIn]: ['cancelled'] }
      },
      order: [['appointmentTime', 'ASC']]
    });

    // Generate available slots based on doctor's schedule
    const availableSlots = [];
    let currentTime = availability.startTime.slice(0, 5); // Format: "HH:MM"
    const endTime = availability.endTime.slice(0, 5);
    const slotDuration = availability.slotDuration || parseInt(duration);

    while (currentTime < endTime) {
      const isSlotAvailable = !existingAppointments.some(apt => {
        const aptStart = apt.appointmentTime.slice(0, 5);
        const aptEnd = new Date(`1970-01-01 ${aptStart}`);
        aptEnd.setMinutes(aptEnd.getMinutes() + apt.duration);
        const aptEndTime = aptEnd.toTimeString().slice(0, 5);

        return currentTime >= aptStart && currentTime < aptEndTime;
      });

      if (isSlotAvailable) {
        availableSlots.push(currentTime);
      }

      // Move to next slot
      const nextTime = new Date(`1970-01-01 ${currentTime}`);
      nextTime.setMinutes(nextTime.getMinutes() + slotDuration);
      currentTime = nextTime.toTimeString().slice(0, 5);

      // Prevent infinite loop
      if (currentTime <= nextTime.toTimeString().slice(0, 5)) break;
    }

    res.json({ 
      availableSlots,
      doctorInfo: {
        name: `Dr. ${doctor.firstName} ${doctor.lastName}`,
        specialization: doctor.specialization
      },
      schedule: {
        dayOfWeek,
        startTime: availability.startTime.slice(0, 5),
        endTime: availability.endTime.slice(0, 5),
        slotDuration: availability.slotDuration
      }
    });
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

module.exports = router;
