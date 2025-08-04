const express = require('express');
const { Op } = require('sequelize');
const { AuditLog, User } = require('../models');
const { auth, authorize, auditLog } = require('../middleware/auth');

const router = express.Router();

// Get audit logs
router.get('/', auth, authorize('admin'), auditLog('VIEW_AUDIT_LOGS'), async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      action, 
      userId, 
      entityType, 
      status, 
      startDate, 
      endDate,
      ipAddress 
    } = req.query;
    
    const offset = (page - 1) * limit;

    const whereClause = {};
    
    if (action) whereClause.action = action;
    if (userId) whereClause.userId = userId;
    if (entityType) whereClause.entityType = entityType;
    if (status) whereClause.status = status;
    if (ipAddress) whereClause.ipAddress = { [Op.iLike]: `%${ipAddress}%` };
    
    if (startDate || endDate) {
      whereClause.timestamp = {};
      if (startDate) whereClause.timestamp[Op.gte] = new Date(startDate);
      if (endDate) whereClause.timestamp[Op.lte] = new Date(endDate);
    }

    const logs = await AuditLog.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['timestamp', 'DESC']]
    });

    res.json({
      logs: logs.rows,
      pagination: {
        total: logs.count,
        page: parseInt(page),
        pages: Math.ceil(logs.count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Get audit log by ID
router.get('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const log = await AuditLog.findByPk(req.params.id, {
      include: [
        {
          model: User,
          attributes: ['id', 'firstName', 'lastName', 'email', 'role'],
          required: false
        }
      ]
    });

    if (!log) {
      return res.status(404).json({ error: 'Audit log not found' });
    }

    res.json({ log });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

// Get audit statistics
router.get('/stats/summary', auth, authorize('admin'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.timestamp = {};
      if (startDate) dateFilter.timestamp[Op.gte] = new Date(startDate);
      if (endDate) dateFilter.timestamp[Op.lte] = new Date(endDate);
    }

    // Get action counts
    const actionStats = await AuditLog.findAll({
      attributes: [
        'action',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('action')), 'count']
      ],
      where: dateFilter,
      group: ['action'],
      order: [[AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('action')), 'DESC']]
    });

    // Get status counts
    const statusStats = await AuditLog.findAll({
      attributes: [
        'status',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('status')), 'count']
      ],
      where: dateFilter,
      group: ['status']
    });

    // Get user activity
    const userStats = await AuditLog.findAll({
      attributes: [
        'userId',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('userId')), 'count']
      ],
      where: {
        ...dateFilter,
        userId: { [Op.ne]: null }
      },
      include: [
        {
          model: User,
          attributes: ['firstName', 'lastName', 'email', 'role']
        }
      ],
      group: ['userId', 'User.id'],
      order: [[AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('userId')), 'DESC']],
      limit: 10
    });

    // Get failed login attempts
    const failedLogins = await AuditLog.count({
      where: {
        ...dateFilter,
        action: 'USER_LOGIN',
        status: 'failed'
      }
    });

    // Get unauthorized access attempts
    const unauthorizedAttempts = await AuditLog.count({
      where: {
        ...dateFilter,
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT'
      }
    });

    res.json({
      actionStats,
      statusStats,
      userStats,
      securityMetrics: {
        failedLogins,
        unauthorizedAttempts
      }
    });
  } catch (error) {
    console.error('Get audit stats error:', error);
    res.status(500).json({ error: 'Failed to fetch audit statistics' });
  }
});

// Get security alerts
router.get('/security/alerts', auth, authorize('admin'), async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    
    // Define security-related actions
    const securityActions = [
      'UNAUTHORIZED_ACCESS_ATTEMPT',
      'USER_LOGIN',
      'PASSWORD_CHANGE',
      'USER_REGISTRATION'
    ];

    const alerts = await AuditLog.findAll({
      where: {
        [Op.or]: [
          {
            action: { [Op.in]: securityActions },
            status: 'failed'
          },
          {
            action: 'UNAUTHORIZED_ACCESS_ATTEMPT'
          }
        ],
        timestamp: {
          [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      include: [
        {
          model: User,
          attributes: ['firstName', 'lastName', 'email', 'role'],
          required: false
        }
      ],
      limit: parseInt(limit),
      order: [['timestamp', 'DESC']]
    });

    // Group by IP address for suspicious activity detection
    const ipActivity = await AuditLog.findAll({
      attributes: [
        'ipAddress',
        [AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('ipAddress')), 'count']
      ],
      where: {
        action: 'USER_LOGIN',
        status: 'failed',
        timestamp: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        },
        ipAddress: { [Op.ne]: null }
      },
      group: ['ipAddress'],
      having: AuditLog.sequelize.where(
        AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('ipAddress')),
        Op.gt,
        5
      ),
      order: [[AuditLog.sequelize.fn('COUNT', AuditLog.sequelize.col('ipAddress')), 'DESC']]
    });

    res.json({
      recentAlerts: alerts,
      suspiciousIPs: ipActivity
    });
  } catch (error) {
    console.error('Get security alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch security alerts' });
  }
});

// Export audit logs
router.get('/export/csv', auth, authorize('admin'), auditLog('EXPORT_AUDIT_LOGS'), async (req, res) => {
  try {
    const { startDate, endDate, action, userId } = req.query;
    
    const whereClause = {};
    if (action) whereClause.action = action;
    if (userId) whereClause.userId = userId;
    if (startDate || endDate) {
      whereClause.timestamp = {};
      if (startDate) whereClause.timestamp[Op.gte] = new Date(startDate);
      if (endDate) whereClause.timestamp[Op.lte] = new Date(endDate);
    }

    const logs = await AuditLog.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          attributes: ['firstName', 'lastName', 'email', 'role'],
          required: false
        }
      ],
      order: [['timestamp', 'DESC']],
      limit: 10000 // Reasonable limit for CSV export
    });

    // Convert to CSV format
    const csvHeader = 'Timestamp,User,Action,Entity Type,Entity ID,IP Address,Status,Metadata\n';
    const csvRows = logs.map(log => {
      const user = log.User ? `${log.User.firstName} ${log.User.lastName} (${log.User.email})` : 'System';
      const metadata = log.metadata ? JSON.stringify(log.metadata).replace(/"/g, '""') : '';
      
      return [
        log.timestamp,
        `"${user}"`,
        log.action,
        log.entityType || '',
        log.entityId || '',
        log.ipAddress || '',
        log.status,
        `"${metadata}"`
      ].join(',');
    }).join('\n');

    const csv = csvHeader + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('Export audit logs error:', error);
    res.status(500).json({ error: 'Failed to export audit logs' });
  }
});

// Clean up old audit logs (admin only)
router.delete('/cleanup', auth, authorize('admin'), auditLog('CLEANUP_AUDIT_LOGS'), async (req, res) => {
  try {
    const { olderThanDays = 365 } = req.body;
    
    const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    
    const deletedCount = await AuditLog.destroy({
      where: {
        timestamp: {
          [Op.lt]: cutoffDate
        }
      }
    });

    res.json({
      message: `Cleaned up ${deletedCount} audit log entries older than ${olderThanDays} days`,
      deletedCount
    });
  } catch (error) {
    console.error('Cleanup audit logs error:', error);
    res.status(500).json({ error: 'Failed to cleanup audit logs' });
  }
});

module.exports = router;
