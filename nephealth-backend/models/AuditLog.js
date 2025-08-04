module.exports = (sequelize, DataTypes) => {
  const AuditLog = sequelize.define('AuditLog', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true, // Can be null for system actions
      references: {
        model: 'users',
        key: 'id',
      },
    },
    action: {
      type: DataTypes.STRING,
      allowNull: false,
      // Actions: LOGIN, LOGOUT, CREATE_PATIENT, UPDATE_PATIENT, CREATE_APPOINTMENT, etc.
    },
    entityType: {
      type: DataTypes.STRING,
      allowNull: true,
      // Type of entity affected: USER, PATIENT, APPOINTMENT, MEDICAL_RECORD
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: true,
      // ID of the affected entity
    },
    oldValues: {
      type: DataTypes.JSON,
      allowNull: true,
      // Previous values (for updates)
    },
    newValues: {
      type: DataTypes.JSON,
      allowNull: true,
      // New values (for creates/updates)
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    sessionId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM('success', 'failed', 'error'),
      defaultValue: 'success',
    },
    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      // Additional context data
    },
  }, {
    tableName: 'audit_logs',
    timestamps: true,
    updatedAt: false, // Audit logs should not be updated
    indexes: [
      {
        fields: ['userId'],
      },
      {
        fields: ['action'],
      },
      {
        fields: ['entityType', 'entityId'],
      },
      {
        fields: ['createdAt'],
      },
      {
        fields: ['ipAddress'],
      },
    ],
  });

  return AuditLog;
};
