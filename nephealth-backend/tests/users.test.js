const request = require('supertest');
const app = require('../server');
const { createTestUsers, authHeaders, testUsers } = require('./helpers');

describe('Users Routes', () => {
  let users;

  beforeEach(async () => {
    users = await createTestUsers();
  });

  describe('GET /api/users', () => {
    test('should get all users as admin', async () => {
      const response = await request(app)
        .get('/api/users')
        .set(authHeaders(users.admin.token))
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

    test('should not get users as non-admin', async () => {
      const response = await request(app)
        .get('/api/users')
        .set(authHeaders(users.patient.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should not get users without authentication', async () => {
      const response = await request(app)
        .get('/api/users')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });

    test('should filter users by role', async () => {
      const response = await request(app)
        .get('/api/users?role=doctor')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.users).toHaveLength(1);
      expect(response.body.users[0].role).toBe('doctor');
    });

    test('should search users by name', async () => {
      const response = await request(app)
        .get('/api/users?search=John')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.users.length).toBeGreaterThan(0);
      expect(response.body.users[0].firstName).toContain('John');
    });

    test('should support pagination', async () => {
      const response = await request(app)
        .get('/api/users?page=1&limit=2')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body.users.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(2);
    });
  });

  describe('GET /api/users/:id', () => {
    test('should get user by ID as admin', async () => {
      const response = await request(app)
        .get(`/api/users/${users.doctor.user.id}`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.id).toBe(users.doctor.user.id);
      expect(response.body.user).not.toHaveProperty('password');
    });

    test('should get own profile as any user', async () => {
      const response = await request(app)
        .get(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.patient.token))
        .expect(200);

      expect(response.body.user.id).toBe(users.patient.user.id);
    });

    test('should not get other user profile as patient', async () => {
      const response = await request(app)
        .get(`/api/users/${users.doctor.user.id}`)
        .set(authHeaders(users.patient.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied');
    });

    test('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/users/550e8400-e29b-41d4-a716-999999999999')
        .set(authHeaders(users.admin.token))
        .expect(404);

      expect(response.body).toHaveProperty('error', 'User not found');
    });
  });

  describe('PUT /api/users/:id', () => {
    test('should update user as admin', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        phone: '+9876543210',
        role: 'receptionist',
        isActive: false
      };

      const response = await request(app)
        .put(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.admin.token))
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'User updated successfully');
      expect(response.body.user.firstName).toBe('Updated');
      expect(response.body.user.lastName).toBe('Name');
      expect(response.body.user.role).toBe('receptionist');
      expect(response.body.user.isActive).toBe(false);
    });

    test('should update own profile', async () => {
      const updateData = {
        firstName: 'SelfUpdated',
        lastName: 'Name',
        phone: '+9876543210'
      };

      const response = await request(app)
        .put(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.patient.token))
        .send(updateData)
        .expect(200);

      expect(response.body.user.firstName).toBe('SelfUpdated');
      expect(response.body.user.lastName).toBe('Name');
    });

    test('should not update role as non-admin', async () => {
      const updateData = {
        firstName: 'Updated',
        role: 'admin' // This should be ignored
      };

      const response = await request(app)
        .put(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.patient.token))
        .send(updateData)
        .expect(200);

      expect(response.body.user.firstName).toBe('Updated');
      expect(response.body.user.role).toBe('patient'); // Should remain unchanged
    });

    test('should update doctor specialization', async () => {
      const updateData = {
        specialization: 'Neurology',
        licenseNumber: 'NEURO123'
      };

      const response = await request(app)
        .put(`/api/users/${users.doctor.user.id}`)
        .set(authHeaders(users.admin.token))
        .send(updateData)
        .expect(200);

      expect(response.body.user.specialization).toBe('Neurology');
      expect(response.body.user.licenseNumber).toBe('NEURO123');
    });

    test('should not update other user profile as non-admin', async () => {
      const response = await request(app)
        .put(`/api/users/${users.doctor.user.id}`)
        .set(authHeaders(users.patient.token))
        .send({ firstName: 'Hacker' })
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied');
    });

    test('should validate input data', async () => {
      const response = await request(app)
        .put(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.admin.token))
        .send({
          firstName: 'A', // Too short
          phone: 'invalid-phone',
          role: 'invalid-role'
        })
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('DELETE /api/users/:id', () => {
    test('should delete user as admin', async () => {
      const response = await request(app)
        .delete(`/api/users/${users.patient.user.id}`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('message', 'User deleted successfully');
    });

    test('should not delete own account', async () => {
      const response = await request(app)
        .delete(`/api/users/${users.admin.user.id}`)
        .set(authHeaders(users.admin.token))
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Cannot delete your own account');
    });

    test('should not delete user as non-admin', async () => {
      const response = await request(app)
        .delete(`/api/users/${users.admin.user.id}`)
        .set(authHeaders(users.patient.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .delete('/api/users/550e8400-e29b-41d4-a716-999999999999')
        .set(authHeaders(users.admin.token))
        .expect(404);

      expect(response.body).toHaveProperty('error', 'User not found');
    });
  });

  describe('PATCH /api/users/:id/deactivate', () => {
    test('should deactivate user as admin', async () => {
      const response = await request(app)
        .patch(`/api/users/${users.patient.user.id}/deactivate`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('message', 'User deactivated successfully');
    });

    test('should not deactivate user as non-admin', async () => {
      const response = await request(app)
        .patch(`/api/users/${users.admin.user.id}/deactivate`)
        .set(authHeaders(users.patient.token))
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });

  describe('PATCH /api/users/:id/activate', () => {
    test('should activate user as admin', async () => {
      // First deactivate the user
      await request(app)
        .patch(`/api/users/${users.patient.user.id}/deactivate`)
        .set(authHeaders(users.admin.token));

      const response = await request(app)
        .patch(`/api/users/${users.patient.user.id}/activate`)
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('message', 'User activated successfully');
    });
  });

  describe('GET /api/users/doctors/list', () => {
    test('should get doctors list', async () => {
      const response = await request(app)
        .get('/api/users/doctors/list')
        .set(authHeaders(users.admin.token))
        .expect(200);

      expect(response.body).toHaveProperty('doctors');
      expect(Array.isArray(response.body.doctors)).toBe(true);
      expect(response.body.doctors.length).toBe(1);
      expect(response.body.doctors[0].role).toBe('doctor');
      expect(response.body.doctors[0]).toHaveProperty('specialization');
    });

    test('should get doctors list as any authenticated user', async () => {
      const response = await request(app)
        .get('/api/users/doctors/list')
        .set(authHeaders(users.patient.token))
        .expect(200);

      expect(response.body).toHaveProperty('doctors');
    });

    test('should not get doctors list without authentication', async () => {
      const response = await request(app)
        .get('/api/users/doctors/list')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });
});
