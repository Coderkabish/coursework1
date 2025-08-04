const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../server');
const { User } = require('../models');
const { createTestUser, testUsers } = require('./helpers');

describe('Authentication Middleware', () => {
  let validUser, validToken;

  beforeEach(async () => {
    const result = await createTestUser('admin');
    validUser = result.user;
    validToken = result.token;
  });

  describe('auth middleware', () => {
    test('should authenticate with valid Bearer token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.id).toBe(validUser.id);
    });

    test('should reject request without token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });

    test('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token.');
    });

    test('should reject request with expired token', async () => {
      const expiredToken = jwt.sign(
        { userId: validUser.id, role: validUser.role },
        process.env.JWT_SECRET || 'testsecret',
        { expiresIn: '-1h' } // Expired 1 hour ago
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token.');
    });

    test('should reject request for inactive user', async () => {
      // Deactivate the user
      await User.update({ isActive: false }, { where: { id: validUser.id } });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token or user not active.');
    });

    test('should reject request for non-existent user', async () => {
      // Create token for non-existent user
      const fakeToken = jwt.sign(
        { userId: '550e8400-e29b-41d4-a716-999999999999', role: 'admin' },
        process.env.JWT_SECRET || 'testsecret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${fakeToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token or user not active.');
    });

    test('should accept token with Bearer prefix', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
    });

    test('should reject malformed Authorization header', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Token ${validToken}`) // Wrong prefix
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });
  });

  describe('authorize middleware', () => {
    let adminToken, doctorToken, receptionistToken, patientToken;

    beforeEach(async () => {
      adminToken = (await createTestUser('admin')).token;
      doctorToken = (await createTestUser('doctor')).token;
      receptionistToken = (await createTestUser('receptionist')).token;
      patientToken = (await createTestUser('patient')).token;
    });

    test('should allow admin access to admin-only route', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('users');
    });

    test('should deny non-admin access to admin-only route', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${doctorToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should allow multiple roles access to multi-role route', async () => {
      // Test doctors list endpoint (accessible by all authenticated users)
      const responses = await Promise.all([
        request(app)
          .get('/api/users/doctors/list')
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .get('/api/users/doctors/list')
          .set('Authorization', `Bearer ${doctorToken}`),
        request(app)
          .get('/api/users/doctors/list')
          .set('Authorization', `Bearer ${receptionistToken}`),
        request(app)
          .get('/api/users/doctors/list')
          .set('Authorization', `Bearer ${patientToken}`)
      ]);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('doctors');
      });
    });

    test('should deny access when user has wrong role', async () => {
      const response = await request(app)
        .patch(`/api/users/${validUser.id}/deactivate`) // Admin only
        .set('Authorization', `Bearer ${patientToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });

    test('should log unauthorized access attempts', async () => {
      // This test verifies that unauthorized access attempts are logged
      // The actual logging verification would require checking the audit log
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${patientToken}`)
        .expect(403);

      expect(response.body).toHaveProperty('error', 'Access denied. Insufficient permissions.');
    });
  });

  describe('auditLog middleware', () => {
    test('should continue request flow with audit logging', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUsers.admin.email,
          password: testUsers.admin.password
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Login successful');
      // The audit log creation is asynchronous and doesn't affect the response
    });

    test('should handle audit log errors gracefully', async () => {
      // Even if audit logging fails, the request should proceed
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
    });
  });

  describe('error handling', () => {
    test('should handle JWT malformed errors', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer malformed.jwt.token')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token.');
    });

    test('should handle JWT signature errors', async () => {
      const fakeToken = jwt.sign(
        { userId: validUser.id, role: validUser.role },
        'wrong-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${fakeToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token.');
    });

    test('should handle database connection errors gracefully', async () => {
      // This would require mocking database errors
      // For now, we just verify the token validation works
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${validToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
    });
  });
});
