const { Sequelize } = require('sequelize');
const config = require('../config/config.js');

const env = process.env.NODE_ENV || 'development';
const sequelize = new Sequelize(config[env]);

// Import models
const User = require('./User')(sequelize, Sequelize.DataTypes);
const Patient = require('./Patient')(sequelize, Sequelize.DataTypes);
const Appointment = require('./Appointment')(sequelize, Sequelize.DataTypes);
const MedicalRecord = require('./MedicalRecord')(sequelize, Sequelize.DataTypes);
const AuditLog = require('./AuditLog')(sequelize, Sequelize.DataTypes);
const DoctorAvailability = require('./DoctorAvailability')(sequelize, Sequelize.DataTypes);

// Define associations
User.hasMany(Patient, { foreignKey: 'doctorId', as: 'patients' });
Patient.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

Patient.hasMany(Appointment, { foreignKey: 'patientId', as: 'appointments' });
Appointment.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });

User.hasMany(Appointment, { foreignKey: 'doctorId', as: 'doctorAppointments' });
Appointment.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

Patient.hasMany(MedicalRecord, { foreignKey: 'patientId', as: 'medicalRecords' });
MedicalRecord.belongsTo(Patient, { foreignKey: 'patientId', as: 'patient' });

User.hasMany(MedicalRecord, { foreignKey: 'doctorId', as: 'createdRecords' });
MedicalRecord.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

User.hasMany(DoctorAvailability, { foreignKey: 'doctorId', as: 'availabilities' });
DoctorAvailability.belongsTo(User, { foreignKey: 'doctorId', as: 'doctor' });

module.exports = {
  sequelize,
  User,
  Patient,
  Appointment,
  MedicalRecord,
  AuditLog,
  DoctorAvailability
};
