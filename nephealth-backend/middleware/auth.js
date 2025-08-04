const jwt = require('jsonwebtoken');
const { User, AuditLog } = require('../models');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') || req.session.token;
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.userId, {
      attributes: { exclude: ['password'] }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid token or user not active.' });
    }

    req.user = user;
    req.token = token;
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
      // Log unauthorized access attempt
      AuditLog.create({
        userId: req.user.id,
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        sessionId: req.sessionID,
        status: 'failed',
        metadata: {
          requiredRoles: roles,
          userRole: req.user.role,
          endpoint: req.originalUrl,
          method: req.method
        }
      }).catch(console.error);

      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }

    next();
  };
};

// Middleware to log user actions
const auditLog = (action, entityType = null) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the action after response is sent
      setImmediate(async () => {
        try {
          const logData = {
            userId: req.user?.id,
            action,
            entityType,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent'),
            sessionId: req.sessionID,
            status: res.statusCode >= 200 && res.statusCode < 300 ? 'success' : 'failed',
            metadata: {
              endpoint: req.originalUrl,
              method: req.method,
              statusCode: res.statusCode
            }
          };

          // Add entity ID if available in response or request
          if (req.params.id) {
            logData.entityId = req.params.id;
          }

          // Add request body for creates/updates (excluding passwords)
          if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
            const sanitizedBody = { ...req.body };
            delete sanitizedBody.password;
            delete sanitizedBody.confirmPassword;
            logData.newValues = sanitizedBody;
          }

          await AuditLog.create(logData);
        } catch (error) {
          console.error('Audit log error:', error);
        }
      });

      originalSend.call(this, data);
    };

    next();
  };
};

module.exports = { auth, authorize, auditLog };
