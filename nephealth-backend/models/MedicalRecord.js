const CryptoJS = require('crypto-js');

module.exports = (sequelize, DataTypes) => {
  const MedicalRecord = sequelize.define('MedicalRecord', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    patientId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'patients',
        key: 'id',
      },
    },
    doctorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    appointmentId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'appointments',
        key: 'id',
      },
    },
    visitDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    chiefComplaint: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('chiefComplaint');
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
          this.setDataValue('chiefComplaint', encrypted);
        }
      },
    },
    historyOfPresentIllness: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('historyOfPresentIllness');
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
          this.setDataValue('historyOfPresentIllness', encrypted);
        }
      },
    },
    physicalExamination: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('physicalExamination');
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
          this.setDataValue('physicalExamination', encrypted);
        }
      },
    },
    diagnosis: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('diagnosis');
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
          this.setDataValue('diagnosis', encrypted);
        }
      },
    },
    prescription: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('prescription');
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
          this.setDataValue('prescription', encrypted);
        }
      },
    },
    labResults: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('labResults');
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
          this.setDataValue('labResults', encrypted);
        }
      },
    },
    followUpInstructions: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('followUpInstructions');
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
          this.setDataValue('followUpInstructions', encrypted);
        }
      },
    },
    vitalSigns: {
      type: DataTypes.JSON,
      allowNull: true,
      // Store as: { bloodPressure: '120/80', heartRate: 72, temperature: 98.6, weight: 70, height: 175 }
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      // Store file paths/URLs
    },
  }, {
    tableName: 'medical_records',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        fields: ['patientId'],
      },
      {
        fields: ['doctorId'],
      },
      {
        fields: ['visitDate'],
      },
    ],
  });

  return MedicalRecord;
};
