module.exports = (sequelize, DataTypes) => {
  const DoctorAvailability = sequelize.define('DoctorAvailability', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    doctorId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    dayOfWeek: {
      type: DataTypes.ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'),
      allowNull: false,
    },
    startTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    endTime: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    isAvailable: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    maxAppointments: {
      type: DataTypes.INTEGER,
      defaultValue: 10,
    },
    slotDuration: {
      type: DataTypes.INTEGER,
      defaultValue: 30, // minutes
    },
  }, {
    paranoid: true,
    indexes: [
      {
        fields: ['doctorId', 'dayOfWeek']
      }
    ]
  });

  DoctorAvailability.associate = function(models) {
    DoctorAvailability.belongsTo(models.User, {
      foreignKey: 'doctorId',
      as: 'Doctor'
    });
  };

  return DoctorAvailability;
};
