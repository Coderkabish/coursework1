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
    appointmentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    appointmentTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    duration: {
      type: DataTypes.INTEGER, // in minutes
      defaultValue: 30,
    },
    type: {
      type: DataTypes.ENUM('consultation', 'follow-up', 'checkup', 'emergency'),
      defaultValue: 'consultation',
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed', 'no-show'),
      defaultValue: 'pending',
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reminderSent: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    reminderSentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledBy: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    cancellationReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  }, {
    tableName: 'appointments',
    timestamps: true,
    paranoid: true,
    hooks: {
      beforeCreate: async (appointment) => {
        // Generate appointment number only if not provided
        if (!appointment.appointmentNumber) {
          const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
          const count = await Appointment.count({
            where: {
              appointmentDate: appointment.appointmentDate,
            },
          });
          appointment.appointmentNumber = `APT${today}${String(count + 1).padStart(3, '0')}`;
        }
      },
    },
    indexes: [
      {
        fields: ['appointmentDate', 'doctorId'],
      },
      {
        fields: ['patientId'],
      },
      {
        fields: ['status'],
      },
    ],
  });

  return Appointment;
};
