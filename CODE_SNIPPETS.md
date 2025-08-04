# Code Snippets for Nephealth Project Documentation

## 1. Backend Authentication Middleware

### JWT Authentication Middleware
```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] }
    });
    
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid token.' });
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Invalid token.' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }
    
    next();
  };
};

module.exports = { auth, authorize };
```

## 2. Database Models

### User Model with Security Features
```javascript
// models/User.js
const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [6, 255],
      },
    },
    role: {
      type: DataTypes.ENUM('doctor', 'receptionist', 'patient', 'admin'),
      allowNull: false,
      defaultValue: 'patient',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    failedLoginAttempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    lockedUntil: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  }, {
    paranoid: true,
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 12);
        }
      },
    },
  });

  User.prototype.comparePassword = function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  return User;
};
```

### Appointment Model
```javascript
// models/Appointment.js
module.exports = (sequelize, DataTypes) => {
  const Appointment = sequelize.define('Appointment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    appointmentNumber: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    appointmentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    appointmentTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed', 'no-show'),
      defaultValue: 'pending',
    },
    type: {
      type: DataTypes.ENUM('consultation', 'follow-up', 'checkup', 'emergency'),
      defaultValue: 'consultation',
    },
  }, {
    paranoid: true,
  });

  return Appointment;
};
```

## 3. API Routes

### Authentication Routes
```javascript
// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');

const router = express.Router();

// Login endpoint
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check if account is locked
    if (user.isLocked()) {
      return res.status(423).json({ error: 'Account is temporarily locked' });
    }

    // Verify password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      await user.incLoginAttempts();
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Reset login attempts on successful login
    await user.resetLoginAttempts();

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
```

### Appointment Routes
```javascript
// routes/appointments.js
const express = require('express');
const { body, validationResult } = require('express-validator');
const { Appointment, Patient, User } = require('../models');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Create appointment
router.post('/', auth, authorize('doctor', 'receptionist', 'patient', 'admin'), [
  body('patientId').isUUID(),
  body('doctorId').isUUID(),
  body('appointmentDate').isISO8601().toDate(),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { patientId, doctorId, appointmentDate, appointmentTime, type, reason } = req.body;

    // Generate appointment number
    const appointmentCount = await Appointment.count();
    const appointmentNumber = `APT-${String(appointmentCount + 1).padStart(6, '0')}`;

    const appointment = await Appointment.create({
      appointmentNumber,
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      type: type || 'consultation',
      reason,
      status: 'pending',
    });

    res.status(201).json({
      message: 'Appointment created successfully',
      appointment
    });
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

// Confirm appointment
router.patch('/:id/confirm', auth, authorize('doctor', 'receptionist', 'admin'), async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    appointment.status = 'confirmed';
    await appointment.save();

    res.json({
      message: 'Appointment confirmed successfully',
      appointment
    });
  } catch (error) {
    console.error('Confirm appointment error:', error);
    res.status(500).json({ error: 'Failed to confirm appointment' });
  }
});

module.exports = router;
```

## 4. Frontend Components

### Authentication Context
```javascript
// contexts/AuthContext.jsx
import { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const login = async (credentials) => {
    try {
      const response = await axios.post('/auth/login', credentials);
      const { user, token } = response.data;
      
      localStorage.setItem('nephealth_token', token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.error || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    localStorage.removeItem('nephealth_token');
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully');
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Protected Route Component
```javascript
// components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children, roles }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
```

### Appointment Management Component
```javascript
// pages/Appointments.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import toast from 'react-hot-toast';

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await api.getAppointments();
      setAppointments(response.appointments || []);
    } catch (error) {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAppointment = async (appointmentId) => {
    try {
      await api.confirmAppointment(appointmentId);
      toast.success('Appointment confirmed');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to confirm appointment');
    }
  };

  const canPerformAction = (appointment, action) => {
    switch (action) {
      case 'confirm':
        return (user.role === 'receptionist' || user.role === 'doctor') && 
               appointment.status === 'pending';
      case 'complete':
        return user.role === 'doctor' && appointment.status === 'confirmed';
      default:
        return false;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Appointments</h1>
        
        {appointments.length > 0 ? (
          <div className="grid gap-6">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold">
                    {appointment.Patient?.firstName} {appointment.Patient?.lastName}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    appointment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    appointment.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                    appointment.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {appointment.status}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <p><span className="font-medium">Date:</span> {appointment.appointmentDate}</p>
                  <p><span className="font-medium">Time:</span> {appointment.appointmentTime}</p>
                  <p><span className="font-medium">Type:</span> {appointment.type}</p>
                </div>
                
                <div className="flex gap-2">
                  {canPerformAction(appointment, 'confirm') && (
                    <button 
                      onClick={() => handleConfirmAppointment(appointment.id)}
                      className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
                    >
                      Confirm
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No appointments found</p>
        )}
      </div>
    </div>
  );
};

export default Appointments;
```

## 5. API Utilities

### Centralized API Communication
```javascript
// utils/api.js
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Add auth token if available
  const token = localStorage.getItem('nephealth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

export const api = {
  // Auth endpoints
  login: (credentials) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),
  
  // Appointment endpoints
  getAppointments: () => apiRequest('/appointments'),
  createAppointment: (data) => apiRequest('/appointments', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  confirmAppointment: (id) => apiRequest(`/appointments/${id}/confirm`, {
    method: 'PATCH',
  }),
  
  // Patient endpoints
  getPatients: () => apiRequest('/patients'),
  createPatient: (data) => apiRequest('/patients', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
};
```

## 6. Database Associations

### Model Associations Setup
```javascript
// models/index.js
const { Sequelize } = require('sequelize');
const config = require('../config/config.js');

const sequelize = new Sequelize(config[env]);

// Import models
const User = require('./User')(sequelize, Sequelize.DataTypes);
const Patient = require('./Patient')(sequelize, Sequelize.DataTypes);
const Appointment = require('./Appointment')(sequelize, Sequelize.DataTypes);

// Define associations
User.hasMany(Patient, { foreignKey: 'doctorId', as: 'patients' });
Patient.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

Patient.hasMany(Appointment, { foreignKey: 'patientId', as: 'appointments' });
Appointment.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });

User.hasMany(Appointment, { foreignKey: 'doctorId', as: 'doctorAppointments' });
Appointment.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

module.exports = {
  sequelize,
  User,
  Patient,
  Appointment,
};
```

## 7. Testing Examples

### Authentication Tests
```javascript
// tests/auth.test.js
const request = require('supertest');
const app = require('../server');

describe('Auth Routes', () => {
  test('should login with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@nephealth.com',
        password: 'password123'
      })
      .expect(200);

    expect(response.body).toHaveProperty('token');
    expect(response.body).toHaveProperty('user');
    expect(response.body.user.email).toBe('admin@nephealth.com');
  });

  test('should not login with invalid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@nephealth.com',
        password: 'wrongpassword'
      })
      .expect(400);

    expect(response.body).toHaveProperty('error', 'Invalid credentials');
  });
});
```

### Appointment Tests
```javascript
// tests/appointments.test.js
describe('Appointment Routes', () => {
  test('should create appointment as patient', async () => {
    const response = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        patientId: patient.id,
        doctorId: doctor.id,
        appointmentDate: '2025-08-05',
        appointmentTime: '10:00',
        type: 'consultation'
      })
      .expect(201);

    expect(response.body.appointment).toHaveProperty('id');
    expect(response.body.appointment.status).toBe('pending');
  });

  test('should confirm appointment as receptionist', async () => {
    const response = await request(app)
      .patch(`/api/appointments/${appointmentId}/confirm`)
      .set('Authorization', `Bearer ${receptionistToken}`)
      .expect(200);

    expect(response.body.appointment.status).toBe('confirmed');
  });
});
```

## 8. Security Implementation

### Input Validation
```javascript
// Validation middleware example
const validateAppointment = [
  body('patientId').isUUID().withMessage('Valid patient ID required'),
  body('doctorId').isUUID().withMessage('Valid doctor ID required'),
  body('appointmentDate').isISO8601().toDate().withMessage('Valid date required'),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Valid time format required (HH:MM)'),
  body('type').optional().isIn(['consultation', 'follow-up', 'checkup', 'emergency'])
    .withMessage('Invalid appointment type'),
];
```

### Data Encryption
```javascript
// Data encryption utility
const CryptoJS = require('crypto-js');

const encryptSensitiveData = (data) => {
  return CryptoJS.AES.encrypt(data, process.env.ENCRYPTION_KEY).toString();
};

const decryptSensitiveData = (encryptedData) => {
  const bytes = CryptoJS.AES.decrypt(encryptedData, process.env.ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};
```

These code snippets demonstrate the key technical implementations in your Nephealth project and can be used in your coursework documentation to show your understanding of full-stack development concepts.
