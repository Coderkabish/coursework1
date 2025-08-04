const { sequelize } = require('../models');

// Setup test database
beforeAll(async () => {
  // Use test database
  process.env.NODE_ENV = 'test';
  process.env.DB_NAME = 'nephealth_test';
  process.env.ENCRYPTION_KEY = 'testkeyfortestingencryptionkey32'; // 32 character key for testing
  process.env.JWT_SECRET = 'test-jwt-secret-key';
  
  try {
    // Authenticate database connection
    await sequelize.authenticate();
    console.log('Test database connected successfully');
    
    // Sync database (recreate tables for tests)
    await sequelize.sync({ force: true });
    console.log('Test database synced');
  } catch (error) {
    console.error('Test database setup failed:', error);
    throw error;
  }
}, 30000); // 30 second timeout

// Cleanup after tests
afterAll(async () => {
  try {
    // Close database connection
    await sequelize.close();
    console.log('Test database connection closed');
  } catch (error) {
    console.error('Error closing test database:', error);
  }
}, 10000);

// Reset database before each test
beforeEach(async () => {
  // Truncate all tables but keep structure
  try {
    await sequelize.truncate({ cascade: true, restartIdentity: true });
  } catch (error) {
    // If truncate fails, try to sync again
    await sequelize.sync({ force: true });
  }
}, 10000);
