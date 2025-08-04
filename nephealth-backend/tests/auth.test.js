const request = require('supertest');
const app = require('../server');
const { User } = require('../models');
const { createTestUser, testUsers } = require('./helpers');

describe('Auth Routes', () => {
  describe('POST /api/auth/register', () => {
    test('should register a new user successfully', async () => {
      const userData = {
        email: 'newuser@test.com',
        password: 'TestPassword123!',
        firstName: 'New',
        lastName: 'User',
        role: 'patient',
        phone: '1234567890'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'User registered successfully');
      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(userData.email);
      expect(response.body.user).not.toHaveProperty('password');
    });

    test('should not register user with invalid email', async () => {
      const userData = {
        email: 'invalid-email',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        role: 'patient'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });

    test('should not register user with weak password', async () => {
      const userData = {
        email: 'test@example.com',
        password: '123',
        firstName: 'Test',
        lastName: 'User',
        role: 'patient'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });

    test('should not register duplicate email', async () => {
      // Create first user
      const { user } = await createTestUser('patient');

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: user.email, // Use the same email as the created user
          password: 'TestPassword123!',
          firstName: 'Another',
          lastName: 'User',
          role: 'patient',
          phone: '1234567893'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'User with this email already exists');
    });

    test('should register doctor with specialization', async () => {
      const doctorData = {
        email: 'newdoctor@test.com',
        password: 'TestPassword123!',
        firstName: 'NewDoctor',
        lastName: 'Test',
        role: 'doctor',
        phone: '1234567890',
        specialization: 'Pediatrics',
        licenseNumber: 'DOC789'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(doctorData)
        .expect(201);

      expect(response.body.user.role).toBe('doctor');
      expect(response.body.user.specialization).toBe('Pediatrics');
      expect(response.body.user.licenseNumber).toBe('DOC789');
    });
  });

  describe('POST /api/auth/login', () => {
    test('should login with valid credentials', async () => {
      // First create a user
      const { user } = await createTestUser('admin');

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: testUsers.admin.password
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Login successful');
      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user).not.toHaveProperty('password');
    });

    test('should not login with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@test.com',
          password: testUsers.admin.password
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid credentials');
    });

    test('should not login with invalid password', async () => {
      // First create a user
      const { user } = await createTestUser('admin');

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid credentials');
    });

    test('should not login with inactive account', async () => {
      // First create a user
      const { user } = await createTestUser('admin');
      
      // Deactivate the user
      await User.update(
        { isActive: false },
        { where: { email: user.email } }
      );

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password: testUsers.admin.password
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Account is inactive');
    });

    test('should validate email format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid-email',
          password: 'password'
        })
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('GET /api/auth/me', () => {
    test('should get user profile with valid token', async () => {
      const { user, token } = await createTestUser('doctor');

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(user.email);
      expect(response.body.user).not.toHaveProperty('password');
    });

    test('should not get profile without token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Access denied. No token provided.');
    });

    test('should not get profile with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Invalid token.');
    });
  });

  describe('POST /api/auth/logout', () => {
    test('should logout successfully', async () => {
      const { token } = await createTestUser('patient');

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Logout successful');
    });

    test('should logout without token (for frontend compatibility)', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Logout successful');
    });
  });

  describe('PUT /api/auth/change-password', () => {
    test('should change password successfully', async () => {
      const { token } = await createTestUser('admin');

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: testUsers.admin.password,
          newPassword: 'NewPassword123!'
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Password changed successfully');
    });

    test('should not change password with wrong current password', async () => {
      const { token } = await createTestUser('admin');

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'wrongpassword',
          newPassword: 'NewPassword123!'
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Current password is incorrect');
    });

    test('should not change password with weak new password', async () => {
      const { token } = await createTestUser('admin');

      const response = await request(app)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: testUsers.admin.password,
          newPassword: 'weak'
        })
        .expect(400);

      expect(response.body).toHaveProperty('errors');
    });
  });
});
