const request = require('supertest');
const app = require('../server');
const { Patient } = require('../models');
const { createTestUsers, authHeaders, testPatient } = require('./helpers');

describe('Patients Routes', () => {
  let users;

  beforeEach(async () => {
    users = await createTestUsers();
  });

  describe('POST /api/patients', () => {
    test('should create patient as admin', async () => {
      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(testPatient)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Patient created successfully');
      expect(response.body).toHaveProperty('patient');
      expect(response.body.patient.firstName).toBe(testPatient.firstName);
      expect(response.body.patient.email).toBe(testPatient.email);
    });

    test('should create patient as doctor and assign doctor', async () => {
      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.doctor.token))
        .send(testPatient)
        .expect(201);

      expect(response.body.patient.doctorId).toBe(users.doctor.user.id);
    });

    test('should create patient as receptionist', async () => {
      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.receptionist.token))
        .send(testPatient)
        .expect(201);

      expect(response.body).toHaveProperty('patient');
    });

    test('should not create patient as patient role', async () => {
      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.patient.token))
        .send(testPatient)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should validate required fields', async () => {
      const invalidPatient = {
        firstName: 'A', // Too short
        email: 'invalid-email',
        phone: 'invalid',
        dateOfBirth: 'invalid-date'
      };

      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(invalidPatient)
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });

    test('should not create patient with duplicate email', async () => {
      // Create first patient
      await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(testPatient);

      // Try to create second patient with same email
      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(testPatient)
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Patient with this email already exists');
    });

    test('should validate blood type', async () => {
      const patientWithInvalidBloodType = {
        ...testPatient,
        bloodType: 'XY+' // Invalid blood type
      };

      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(patientWithInvalidBloodType)
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });

    test('should validate gender', async () => {
      const patientWithInvalidGender = {
        ...testPatient,
        gender: 'invalid'
      };

      const response = await request(app)
        .post('/api/patients')
        .set(authHeaders(users.admin.token))
        .send(patientWithInvalidGender)
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('GET /api/patients', () => {
    beforeEach(async () => {
      // Create test patients
      await Patient.create({
        ...testPatient,
        doctorId: users.doctor.user.id
      });
      
      await Patient.create({
        ...testPatient,
        email: 'patient2@test.com',
        firstName: 'Patient2',
        doctorId: users.doctor.user.id
      });
    });

    test('should get all patients as admin', async () => {
      const response = await request(app)
        .get('/api/patients')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('patients');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.patients)).toBe(true);
      expect(response.body.patients.length).toBe(2);
    });

    test('should get only assigned patients as doctor', async () => {
      const response = await request(app)
        .get('/api/patients')
        .set(authHeaders(users.doctor.token))
        .expect(200);

      expect(response.body.patients.length).toBe(2);
      response.body.patients.forEach(patient => {
        expect(patient.doctorId).toBe(users.doctor.user.id);
      });
    });

    test('should get all patients as receptionist', async () => {
      const response = await request(app)
        .get('/api/patients')
        .set(authHeaders(users.receptionist.token))
        .expect(200);

      expect(response.body.patients.length).toBe(2);
    });

    test('should not get patients as patient role', async () => {
      const response = await request(app)
        .get('/api/patients')
        .set(authHeaders(users.patient.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should support search functionality', async () => {
      const response = await request(app)
        .get('/api/patients?search=Patient2')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.patients.length).toBe(1);
      expect(response.body.patients[0].firstName).toBe('Patient2');
    });

    test('should support pagination', async () => {
      const response = await request(app)
        .get('/api/patients?page=1&limit=1')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.patients.length).toBe(1);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(1);
      expect(response.body.pagination.total).toBe(2);
    });

    test('should filter by doctor', async () => {
      const response = await request(app)
        .get(`/api/patients?doctorId=${users.doctor.user.id}`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.patients.length).toBe(2);
      response.body.patients.forEach(patient => {
        expect(patient.doctorId).toBe(users.doctor.user.id);
      });
    });
  });

  describe('GET /api/patients/:id', () => {
    let patient;

    beforeEach(async () => {
      patient = await Patient.create({
        ...testPatient,
        doctorId: users.doctor.user.id
      });
    });

    test('should get patient by ID as admin', async () => {
      const response = await request(app)
        .get(`/api/patients/${patient.id}`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('patient');
      expect(response.body.patient.id).toBe(patient.id);
      expect(response.body.patient).toHaveProperty('doctor');
    });

    test('should get assigned patient as doctor', async () => {
      const response = await request(app)
        .get(`/api/patients/${patient.id}`)
        .set(authHeaders(users.doctor.token))
        .expect(200);

      expect(response.body.patient.id).toBe(patient.id);
    });

    test('should not get unassigned patient as doctor', async () => {
      // Create patient assigned to another doctor
      const otherPatient = await Patient.create({
        ...testPatient,
        email: 'other@test.com',
        doctorId: users.admin.user.id // Different doctor
      });

      const response = await request(app)
        .get(`/api/patients/${otherPatient.id}`)
        .set(authHeaders(users.doctor.token))
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Patient not found');
    });

    test('should return 404 for non-existent patient', async () => {
      const response = await request(app)
        .get('/api/patients/550e8400-e29b-41d4-a716-999999999999')
        .set(authHeaders(users.admin.token))
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Patient not found');
    });
  });

  describe('PUT /api/patients/:id', () => {
    let patient;

    beforeEach(async () => {
      patient = await Patient.create({
        ...testPatient,
        doctorId: users.doctor.user.id
      });
    });

    test('should update patient as admin', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Patient',
        phone: '+9876543210'
      };

      const response = await request(app)
        .put(`/api/patients/${patient.id}`)
        .set(authHeaders(users.admin.token))
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Patient updated successfully');
      expect(response.body.patient.firstName).toBe('Updated');
      expect(response.body.patient.lastName).toBe('Patient');
    });

    test('should update assigned patient as doctor', async () => {
      const updateData = {
        allergies: 'Updated allergies',
        medicalHistory: 'Updated history'
      };

      const response = await request(app)
        .put(`/api/patients/${patient.id}`)
        .set(authHeaders(users.doctor.token))
        .send(updateData)
        .expect(200);

      expect(response.body.patient.allergies).toBe('Updated allergies');
      expect(response.body.patient.medicalHistory).toBe('Updated history');
    });

    test('should not update unassigned patient as doctor', async () => {
      const otherPatient = await Patient.create({
        ...testPatient,
        email: 'other@test.com',
        doctorId: users.admin.user.id
      });

      const response = await request(app)
        .put(`/api/patients/${otherPatient.id}`)
        .set(authHeaders(users.doctor.token))
        .send({ firstName: 'Hacker' })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Patient not found');
    });

    test('should validate update data', async () => {
      const response = await request(app)
        .put(`/api/patients/${patient.id}`)
        .set(authHeaders(users.admin.token))
        .send({
          firstName: 'A', // Too short
          email: 'invalid-email',
          phone: 'invalid'
        })
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('DELETE /api/patients/:id', () => {
    let patient;

    beforeEach(async () => {
      patient = await Patient.create({
        ...testPatient,
        doctorId: users.doctor.user.id
      });
    });

    test('should delete patient as admin', async () => {
      const response = await request(app)
        .delete(`/api/patients/${patient.id}`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Patient deleted successfully');
    });

    test('should not delete patient as non-admin', async () => {
      const response = await request(app)
        .delete(`/api/patients/${patient.id}`)
        .set(authHeaders(users.doctor.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should return 404 for non-existent patient', async () => {
      const response = await request(app)
        .delete('/api/patients/550e8400-e29b-41d4-a716-999999999999')
        .set(authHeaders(users.admin.token))
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Patient not found');
    });
  });

  describe('PATCH /api/patients/:id/assign-doctor', () => {
    let patient;

    beforeEach(async () => {
      patient = await Patient.create(testPatient);
    });

    test('should assign doctor to patient as admin', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.admin.token))
        .send({ doctorId: users.doctor.user.id })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Doctor assigned to patient successfully');
    });

    test('should assign doctor to patient as receptionist', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.receptionist.token))
        .send({ doctorId: users.doctor.user.id })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Doctor assigned to patient successfully');
    });

    test('should not assign doctor as patient role', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.patient.token))
        .send({ doctorId: users.doctor.user.id })
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should not assign non-existent doctor', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.admin.token))
        .send({ doctorId: '550e8400-e29b-41d4-a716-999999999999' })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Doctor not found or inactive');
    });

    test('should not assign non-doctor user', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.admin.token))
        .send({ doctorId: users.admin.user.id })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Doctor not found or inactive');
    });

    test('should validate doctor ID format', async () => {
      const response = await request(app)
        .patch(`/api/patients/${patient.id}/assign-doctor`)
        .set(authHeaders(users.admin.token))
        .send({ doctorId: 'invalid-uuid' })
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });
});
