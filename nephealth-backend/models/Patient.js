const CryptoJS = require('crypto-js');

module.exports = (sequelize, DataTypes) => {
  const Patient = sequelize.define('Patient', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    patientId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    firstName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 50],
      },
    },
    lastName: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [2, 50],
      },
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        is: /^[\+]?[1-9][\d]{0,15}$/,
      },
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    gender: {
      type: DataTypes.ENUM('male', 'female', 'other'),
      allowNull: false,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('address');
        if (!rawValue) return null;
        try {
          const bytes = CryptoJS.AES.decrypt(rawValue, process.env.ENCRYPTION_KEY);
          return bytes.toString(CryptoJS.enc.Utf8);
        } catch (error) {
          return rawValue; // Return raw value if decryption fails
        }
      },
      set(value) {
        if (value) {
          const encrypted = CryptoJS.AES.encrypt(value, process.env.ENCRYPTION_KEY).toString();
          this.setDataValue('address', encrypted);
        }
      },
    },
    emergencyContact: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('emergencyContact');
        if (!rawValue) return null;
        try {
          const bytes = CryptoJS.AES.decrypt(rawValue, process.env.ENCRYPTION_KEY);
          return bytes.toString(CryptoJS.enc.Utf8);
        } catch (error) {
          return rawValue;
        }
      },
      set(value) {
        if (value) {
          const encrypted = CryptoJS.AES.encrypt(value, process.env.ENCRYPTION_KEY).toString();
          this.setDataValue('emergencyContact', encrypted);
        }
      },
    },
    bloodType: {
      type: DataTypes.ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
      allowNull: true,
    },
    allergies: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('allergies');
        if (!rawValue) return null;
        try {
          const bytes = CryptoJS.AES.decrypt(rawValue, process.env.ENCRYPTION_KEY);
          return bytes.toString(CryptoJS.enc.Utf8);
        } catch (error) {
          return rawValue;
        }
      },
      set(value) {
        if (value) {
          const encrypted = CryptoJS.AES.encrypt(value, process.env.ENCRYPTION_KEY).toString();
          this.setDataValue('allergies', encrypted);
        }
      },
    },
    medicalHistory: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('medicalHistory');
        if (!rawValue) return null;
        try {
          const bytes = CryptoJS.AES.decrypt(rawValue, process.env.ENCRYPTION_KEY);
          return bytes.toString(CryptoJS.enc.Utf8);
        } catch (error) {
          return rawValue;
        }
      },
      set(value) {
        if (value) {
          const encrypted = CryptoJS.AES.encrypt(value, process.env.ENCRYPTION_KEY).toString();
          this.setDataValue('medicalHistory', encrypted);
        }
      },
    },
    doctorId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  }, {
    tableName: 'patients',
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeCreate: async (patient) => {
        // Generate patient ID only if not provided
        if (!patient.patientId) {
          const count = await Patient.count();
          patient.patientId = `P${String(count + 1).padStart(6, '0')}`;
        }
      },
    },
  });

  return Patient;
};
