const jwt = require('jsonwebtoken');
const { User } = require('../models');
const bcrypt = require('bcryptjs');

// Test user data
const testUsers = {
  admin: {
    email: 'admin@test.com',
    password: 'TestPassword123!',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    phone: '1234567890',
    isActive: true
  },
  doctor: {
    email: 'doctor@test.com',
    password: 'TestPassword123!',
    firstName: 'John',
    lastName: 'Smith',
    role: 'doctor',
    phone: '1234567891',
    specialization: 'Cardiology',
    licenseNumber: 'DOC123456',
    isActive: true
  },
  patient: {
    email: 'patient@test.com',
    password: 'TestPassword123!',
    firstName: 'Jane',
    lastName: 'Doe',
    role: 'patient',
    phone: '1234567892',
    dateOfBirth: '1990-01-01',
    gender: 'female',
    isActive: true
  },
  receptionist: {
    email: 'receptionist@test.com',
    password: 'TestPassword123!',
    firstName: 'Sarah',
    lastName: 'Wilson',
    role: 'receptionist',
    phone: '1234567893',
    isActive: true
  }
};

// Generate JWT token for testing
const generateJWT = (user) => {
  return jwt.sign(
    { 
      userId: user.id, 
      email: user.email, 
      role: user.role 
    },
    process.env.JWT_SECRET || 'test-secret',
    { expiresIn: '1h' }
  );
};

// Generate unique email to avoid conflicts
const generateUniqueEmail = (baseEmail) => {
  const timestamp = Date.now();
  const randomNum = Math.floor(Math.random() * 1000);
  const [name, domain] = baseEmail.split('@');
  return `${name}_${timestamp}_${randomNum}@${domain}`;
};

// Generate unique license number for doctors
const generateUniqueLicenseNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const randomNum = Math.floor(Math.random() * 1000);
  return `DOC${timestamp}${randomNum}`;
};

// Helper function to create a test user
const createTestUser = async (role = 'patient') => {
  const userData = { ...testUsers[role] };
  userData.email = generateUniqueEmail(userData.email);
  
  // Generate unique license number for doctors
  if (role === 'doctor' && userData.licenseNumber) {
    userData.licenseNumber = generateUniqueLicenseNumber();
  }
  
  try {
    // Don't hash password manually - let the User model hooks handle it
    const user = await User.create(userData);
    
    const token = generateJWT(user);
    return { user, token };
  } catch (error) {
    console.error('Error creating test user:', error);
    throw error;
  }
};

// Helper function to create multiple test users
const createTestUsers = async (roles = ['admin', 'doctor', 'patient', 'receptionist']) => {
  const users = {};
  
  for (const role of roles) {
    const userData = { ...testUsers[role] };
    userData.email = generateUniqueEmail(userData.email);
    
    // Generate unique license number for doctors
    if (role === 'doctor' && userData.licenseNumber) {
      userData.licenseNumber = generateUniqueLicenseNumber();
    }
    
    try {
      // Don't hash password manually - let the User model hooks handle it
      const user = await User.create(userData);
      
      const token = generateJWT(user);
      users[role] = { user, token };
    } catch (error) {
      console.error(`Error creating test user for role ${role}:`, error);
      throw error;
    }
  }
  
  return users;
};

// Create authorization headers for requests
const createAuthHeaders = (token) => {
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};

// Generate unique patient ID
const generateUniquePatientId = () => {
  const timestamp = Date.now().toString().slice(-6);
  const randomNum = Math.floor(Math.random() * 1000);
  return `P${timestamp}${randomNum}`;
};

// Generate unique appointment number
const generateUniqueAppointmentNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const randomNum = Math.floor(Math.random() * 1000);
  return `APT${timestamp}${randomNum}`;
};

// Patient test data
const createPatientData = (overrides = {}) => {
  return {
    patientId: generateUniquePatientId(), // Add the required patientId
    firstName: 'Test',
    lastName: 'Patient',
    email: generateUniqueEmail('testpatient@example.com'),
    phone: '9876543210',
    dateOfBirth: '1985-06-15',
    gender: 'male',
    address: '123 Test Street, Test City',
    bloodType: 'O+', // Changed from bloodGroup to bloodType
    emergencyContact: JSON.stringify({
      name: 'Emergency Contact',
      phone: '9876543211',
      relationship: 'Spouse'
    }),
    medicalHistory: 'No known allergies',
    ...overrides
  };
};

// Appointment test data
const createAppointmentData = (doctorId, patientId, overrides = {}) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  return {
    appointmentNumber: generateUniqueAppointmentNumber(), // Add required appointment number
    doctorId,
    patientId,
    appointmentDate: tomorrow.toISOString().split('T')[0],
    appointmentTime: '10:00',
    reason: 'Regular checkup',
    status: 'pending', // Changed from 'scheduled' to match enum
    ...overrides
  };
};

module.exports = {
  testUsers,
  generateJWT,
  generateUniqueEmail,
  generateUniqueLicenseNumber,
  generateUniquePatientId,
  generateUniqueAppointmentNumber,
  createTestUser,
  createTestUsers,
  createAuthHeaders,
  createPatientData,
  createAppointmentData
};
