const express = require('express');
const { Op } = require('sequelize');
const { User, Patient, Appointment, MedicalRecord, AuditLog, sequelize } = require('../models');
const { auth, authorize, auditLog } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Dashboard statistics
router.get('/dashboard', auth, authorize('admin'), auditLog('VIEW_ADMIN_DASHBOARD'), async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));

    const stats = await Promise.all([
      // Total counts
      User.count({ where: { isActive: true } }),
      Patient.count({ where: { isActive: true } }),
      Appointment.count(),
      MedicalRecord.count(),

      // Today's appointments
      Appointment.count({
        where: {
          appointmentDate: new Date().toISOString().split('T')[0],
          status: { [Op.notIn]: ['cancelled'] }
        }
      }),

      // Pending appointments
      Appointment.count({
        where: { status: 'pending' }
      }),

      // This month's appointments
      Appointment.count({
        where: {
          appointmentDate: { [Op.gte]: startOfMonth },
          status: { [Op.notIn]: ['cancelled'] }
        }
      }),

      // Active doctors
      User.count({
        where: {
          role: 'doctor',
          isActive: true
        }
      }),

      // Recent registrations (last 7 days)
      User.count({
        where: {
          createdAt: { [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      }),

      // Completed appointments this month
      Appointment.count({
        where: {
          status: 'completed',
          appointmentDate: { [Op.gte]: startOfMonth }
        }
      })
    ]);

    // Get appointment trends (last 30 days)
    const appointmentTrends = await Appointment.findAll({
      attributes: [
        [sequelize.fn('DATE', sequelize.col('appointmentDate')), 'date'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      where: {
        appointmentDate: {
          [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      },
      group: [sequelize.fn('DATE', sequelize.col('appointmentDate'))],
      order: [[sequelize.fn('DATE', sequelize.col('appointmentDate')), 'ASC']]
    });

    // Get top doctors by appointment count (simplified query)
    const topDoctors = await User.findAll({
      attributes: ['id', 'firstName', 'lastName', 'specialization'],
      where: {
        role: 'doctor',
        isActive: true
      },
      include: [
        {
          model: Appointment,
          as: 'doctorAppointments',
          attributes: ['id'],
          where: {
            appointmentDate: { [Op.gte]: startOfMonth }
          },
          required: false
        }
      ],
      order: [['firstName', 'ASC']],
      limit: 5
    });

    // Add appointment count manually to avoid complex GROUP BY issues
    const topDoctorsWithCount = topDoctors.map(doctor => ({
      id: doctor.id,
      firstName: doctor.firstName,
      lastName: doctor.lastName,
      specialization: doctor.specialization,
      appointmentCount: doctor.doctorAppointments ? doctor.doctorAppointments.length : 0
    }));

    res.json({
      overview: {
        totalUsers: stats[0],
        totalPatients: stats[1],
        totalAppointments: stats[2],
        totalRecords: stats[3],
        todaysAppointments: stats[4],
        pendingAppointments: stats[5],
        monthlyAppointments: stats[6],
        activeDoctors: stats[7],
        recentRegistrations: stats[8],
        completedAppointments: stats[9]
      },
      trends: {
        appointments: appointmentTrends
      },
      topDoctors: topDoctorsWithCount
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get all users with advanced filtering
router.get('/users', auth, authorize('admin'), auditLog('VIEW_ALL_USERS'), async (req, res) => {
  try {
    const { page = 1, limit = 10, role, status, search, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (role) whereClause.role = role;
    if (status === 'active') whereClause.isActive = true;
    if (status === 'inactive') whereClause.isActive = false;
    
    if (search) {
      whereClause[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }

    const users = await User.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder]]
    });

    res.json({
      users: users.rows,
      pagination: {
        total: users.count,
        page: parseInt(page),
        pages: Math.ceil(users.count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// User management - bulk operations
router.patch('/users/bulk-action', auth, authorize('admin'), auditLog('BULK_USER_ACTION'), async (req, res) => {
  try {
    const { userIds, action } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'User IDs array is required' });
    }

    let updateData = {};
    switch (action) {
      case 'activate':
        updateData = { isActive: true };
        break;
      case 'deactivate':
        updateData = { isActive: false };
        break;
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    const result = await User.update(updateData, {
      where: {
        id: { [Op.in]: userIds }
      }
    });

    res.json({
      message: `Users ${action}d successfully`,
      affectedRows: result[0]
    });
  } catch (error) {
    console.error('Bulk user action error:', error);
    res.status(500).json({ error: 'Failed to perform bulk action' });
  }
});

// System reports
router.get('/reports', auth, authorize('admin'), auditLog('VIEW_SYSTEM_REPORTS'), async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter[Op.gte] = new Date(startDate);
    if (endDate) dateFilter[Op.lte] = new Date(endDate);

    let report = {};

    switch (type) {
      case 'appointments':
        report = await generateAppointmentReport(dateFilter);
        break;
      case 'patients':
        report = await generatePatientReport(dateFilter);
        break;
      case 'doctors':
        report = await generateDoctorReport(dateFilter);
        break;
      case 'activity':
        report = await generateActivityReport(dateFilter);
        break;
      default:
        return res.status(400).json({ error: 'Invalid report type' });
    }

    res.json({ report });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Database backup
router.post('/backup', auth, authorize('admin'), auditLog('DATABASE_BACKUP'), async (req, res) => {
  try {
    const backupDir = path.join(__dirname, '../backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `nephealth_backup_${timestamp}.json`);

    // Get all data (excluding sensitive info)
    const backup = {
      timestamp: new Date().toISOString(),
      users: await User.findAll({
        attributes: { exclude: ['password'] },
        where: { isActive: true }
      }),
      patients: await Patient.findAll(),
      appointments: await Appointment.findAll(),
      medicalRecords: await MedicalRecord.findAll(),
      auditLogs: await AuditLog.findAll({
        where: {
          createdAt: {
            [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
          }
        }
      })
    };

    fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2));

    res.json({
      message: 'Backup created successfully',
      filename: path.basename(backupFile),
      timestamp: backup.timestamp
    });
  } catch (error) {
    console.error('Backup error:', error);
    res.status(500).json({ error: 'Failed to create backup' });
  }
});

// Get system settings
router.get('/settings', auth, authorize('admin'), async (req, res) => {
  try {
    // In a real application, you would store these in a settings table
    const settings = {
      appointmentDuration: 30,
      workingHours: {
        start: '09:00',
        end: '17:00'
      },
      allowPatientSelfBooking: true,
      reminderSettings: {
        email: true,
        sms: false,
        hoursBeforeAppointment: 24
      },
      securitySettings: {
        sessionTimeout: 24,
        maxFailedLogins: 5,
        lockoutDuration: 120
      }
    };

    res.json({ settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Helper functions for reports
async function generateAppointmentReport(dateFilter) {
  const appointments = await Appointment.findAll({
    where: dateFilter.length ? { appointmentDate: dateFilter } : {},
    include: [
      { model: Patient, as: 'patient', attributes: ['firstName', 'lastName'] },
      { model: User, as: 'doctor', attributes: ['firstName', 'lastName', 'specialization'] }
    ]
  });

  const statusCounts = appointments.reduce((acc, apt) => {
    acc[apt.status] = (acc[apt.status] || 0) + 1;
    return acc;
  }, {});

  const typeCounts = appointments.reduce((acc, apt) => {
    acc[apt.type] = (acc[apt.type] || 0) + 1;
    return acc;
  }, {});

  return {
    total: appointments.length,
    statusBreakdown: statusCounts,
    typeBreakdown: typeCounts,
    recentAppointments: appointments.slice(0, 100) // Limit for performance
  };
}

async function generatePatientReport(dateFilter) {
  const patients = await Patient.findAll({
    where: dateFilter.length ? { createdAt: dateFilter } : {},
    include: [
      { model: User, as: 'doctor', attributes: ['firstName', 'lastName'] }
    ]
  });

  const genderCounts = patients.reduce((acc, patient) => {
    acc[patient.gender] = (acc[patient.gender] || 0) + 1;
    return acc;
  }, {});

  // Calculate age groups
  const ageGroups = patients.reduce((acc, patient) => {
    const birthDate = new Date(patient.dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    
    let ageGroup;
    if (age < 18) ageGroup = 'Under 18';
    else if (age < 30) ageGroup = '18-29';
    else if (age < 50) ageGroup = '30-49';
    else if (age < 65) ageGroup = '50-64';
    else ageGroup = '65+';
    
    acc[ageGroup] = (acc[ageGroup] || 0) + 1;
    return acc;
  }, {});

  return {
    total: patients.length,
    genderBreakdown: genderCounts,
    ageGroups,
    patients: patients.slice(0, 100)
  };
}

async function generateDoctorReport(dateFilter) {
  const doctors = await User.findAll({
    where: {
      role: 'doctor',
      isActive: true,
      ...(dateFilter.length ? { createdAt: dateFilter } : {})
    },
    include: [
      {
        model: Appointment,
        as: 'doctorAppointments',
        attributes: ['id', 'status'],
        required: false
      }
    ]
  });

  const doctorStats = doctors.map(doctor => ({
    id: doctor.id,
    name: `${doctor.firstName} ${doctor.lastName}`,
    specialization: doctor.specialization,
    totalAppointments: doctor.doctorAppointments.length,
    completedAppointments: doctor.doctorAppointments.filter(apt => apt.status === 'completed').length
  }));

  // Calculate specialization breakdown
  const specializationBreakdown = doctors.reduce((acc, doctor) => {
    const spec = doctor.specialization || 'General';
    acc[spec] = (acc[spec] || 0) + 1;
    return acc;
  }, {});

  // Get top doctors by appointment count
  const topDoctors = doctorStats
    .sort((a, b) => b.totalAppointments - a.totalAppointments)
    .slice(0, 5);

  return {
    total: doctors.length,
    doctorStats,
    specializationBreakdown,
    topDoctors
  };
}

async function generateActivityReport(dateFilter) {
  const activities = await AuditLog.findAll({
    where: dateFilter.length ? { createdAt: dateFilter } : {},
    limit: 1000,
    order: [['createdAt', 'DESC']]
  });

  const actionCounts = activities.reduce((acc, activity) => {
    acc[activity.action] = (acc[activity.action] || 0) + 1;
    return acc;
  }, {});

  return {
    total: activities.length,
    actionBreakdown: actionCounts,
    recentActivities: activities.slice(0, 50)
  };
}

module.exports = router;
