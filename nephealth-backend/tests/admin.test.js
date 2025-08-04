const request = require('supertest');
const app = require('../server');
const { createTestUsers, createAuthHeaders, createPatientData, createAppointmentData } = require('./helpers');
const { User, Patient, Appointment } = require('../models');

describe('Admin Routes', () => {
  let users;

  beforeEach(async () => {
    users = await createTestUsers();
    
    // Create some test data
    const patient = await Patient.create({
      ...createPatientData(),
      doctorId: users.doctor.user.id
    });

    await Appointment.create({
      ...createAppointmentData(users.doctor.user.id, patient.id, {
        appointmentDate: '2025-08-01',
        appointmentTime: '10:00',
        duration: 30,
        type: 'consultation',
        reason: 'Test appointment'
      })
    });
  });

  describe('GET /api/admin/dashboard', () => {
    test('should get dashboard statistics as admin', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('overview');
      expect(response.body).toHaveProperty('trends');
      expect(response.body).toHaveProperty('topDoctors');

      expect(response.body.overview).toHaveProperty('totalUsers');
      expect(response.body.overview).toHaveProperty('totalPatients');
      expect(response.body.overview).toHaveProperty('totalAppointments');
      expect(response.body.overview).toHaveProperty('activeDoctors');

      expect(typeof response.body.overview.totalUsers).toBe('number');
      expect(typeof response.body.overview.totalPatients).toBe('number');
      expect(typeof response.body.overview.totalAppointments).toBe('number');
    });

    test('should not get dashboard as non-admin', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should not get dashboard without authentication', async () => {
      const response = await request(app)
        .get('/api/admin/dashboard')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });

  describe('GET /api/admin/users', () => {
    test('should get all users with filtering as admin', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('users');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.users)).toBe(true);
      expect(response.body.users.length).toBe(4); // All test users

      // Check that passwords are not included
      response.body.users.forEach(user => {
        expect(user).not.toHaveProperty('password');
      });
    });

    test('should filter users by role', async () => {
      const response = await request(app)
        .get('/api/admin/users?role=doctor')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body.users).toHaveLength(1);
      expect(response.body.users[0].role).toBe('doctor');
    });

    test('should filter users by status', async () => {
      // First deactivate a user
      await User.update(
        { isActive: false },
        { where: { id: users.patient.user.id } }
      );

      const response = await request(app)
        .get('/api/admin/users?status=active')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body.users.length).toBe(3); // Active users only
      response.body.users.forEach(user => {
        expect(user.isActive).toBe(true);
      });
    });

    test('should search users by name', async () => {
      const response = await request(app)
        .get('/api/admin/users?search=John')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body.users.length).toBeGreaterThan(0);
      expect(response.body.users[0].firstName).toContain('John');
    });

    test('should support pagination', async () => {
      const response = await request(app)
        .get('/api/admin/users?page=1&limit=2')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body.users.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(2);
    });

    test('should support sorting', async () => {
      const response = await request(app)
        .get('/api/admin/users?sortBy=firstName&sortOrder=ASC')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body.users.length).toBeGreaterThan(1);
      // Check if sorted by firstName ascending
      for (let i = 1; i < response.body.users.length; i++) {
        expect(response.body.users[i].firstName >= response.body.users[i-1].firstName).toBe(true);
      }
    });

    test('should not get users as non-admin', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });

  describe('PATCH /api/admin/users/bulk-action', () => {
    test('should activate users in bulk as admin', async () => {
      // First deactivate some users
      await User.update(
        { isActive: false },
        { where: { id: [users.patient.user.id, users.receptionist.user.id] } }
      );

      const response = await request(app)
        .patch('/api/admin/users/bulk-action')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .send({
          userIds: [users.patient.user.id, users.receptionist.user.id],
          action: 'activate'
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Users activated successfully');
      expect(response.body.affectedRows).toBe(2);
    });

    test('should deactivate users in bulk as admin', async () => {
      const response = await request(app)
        .patch('/api/admin/users/bulk-action')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .send({
          userIds: [users.patient.user.id, users.receptionist.user.id],
          action: 'deactivate'
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Users deactivated successfully');
      expect(response.body.affectedRows).toBe(2);
    });

    test('should validate user IDs array', async () => {
      const response = await request(app)
        .patch('/api/admin/users/bulk-action')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .send({
          userIds: [],
          action: 'activate'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'User IDs array is required');
    });

    test('should validate action type', async () => {
      const response = await request(app)
        .patch('/api/admin/users/bulk-action')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .send({
          userIds: [users.patient.user.id],
          action: 'invalid'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Invalid action');
    });

    test('should not perform bulk actions as non-admin', async () => {
      const response = await request(app)
        .patch('/api/admin/users/bulk-action')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .send({
          userIds: [users.patient.user.id],
          action: 'activate'
        })
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });

  describe('GET /api/admin/reports', () => {
    test('should generate appointment report as admin', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=appointments')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('report');
      expect(response.body.report).toHaveProperty('total');
      expect(response.body.report).toHaveProperty('statusBreakdown');
      expect(response.body.report).toHaveProperty('recentAppointments');
    });

    test('should generate patient report as admin', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=patients')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('report');
      expect(response.body.report).toHaveProperty('total');
      expect(response.body.report).toHaveProperty('genderBreakdown');
      expect(response.body.report).toHaveProperty('ageGroups');
    });

    test('should generate doctor report as admin', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=doctors')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('report');
      expect(response.body.report).toHaveProperty('total');
      expect(response.body.report).toHaveProperty('specializationBreakdown');
      expect(response.body.report).toHaveProperty('topDoctors');
    });

    test('should generate activity report as admin', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=activity')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('report');
      expect(response.body.report).toHaveProperty('total');
      expect(response.body.report).toHaveProperty('actionBreakdown');
      expect(response.body.report).toHaveProperty('recentActivities');
    });

    test('should validate report type', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=invalid')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Invalid report type');
    });

    test('should support date filtering', async () => {
      const startDate = '2025-01-01';
      const endDate = '2025-12-31';

      const response = await request(app)
        .get(`/api/admin/reports?type=appointments&startDate=${startDate}&endDate=${endDate}`)
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('report');
    });

    test('should not generate reports as non-admin', async () => {
      const response = await request(app)
        .get('/api/admin/reports?type=appointments')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });

  describe('POST /api/admin/backup', () => {
    test('should create database backup as admin', async () => {
      const response = await request(app)
        .post('/api/admin/backup')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Backup created successfully');
      expect(response.body).toHaveProperty('filename');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body.filename).toMatch(/nephealth_backup_.*\.json/);
    });

    test('should not create backup as non-admin', async () => {
      const response = await request(app)
        .post('/api/admin/backup')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should not create backup without authentication', async () => {
      const response = await request(app)
        .post('/api/admin/backup')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });

  describe('GET /api/admin/settings', () => {
    test('should get system settings as admin', async () => {
      const response = await request(app)
        .get('/api/admin/settings')
        .set("Authorization", `Bearer ${users.admin.token}`)
        .expect(200);

      expect(response.body).toHaveProperty('settings');
      expect(response.body.settings).toHaveProperty('appointmentDuration');
      expect(response.body.settings).toHaveProperty('workingHours');
      expect(response.body.settings).toHaveProperty('allowPatientSelfBooking');
      expect(response.body.settings).toHaveProperty('reminderSettings');
      expect(response.body.settings).toHaveProperty('securitySettings');
    });

    test('should not get settings as non-admin', async () => {
      const response = await request(app)
        .get('/api/admin/settings')
        .set("Authorization", `Bearer ${users.doctor.token}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });
});
