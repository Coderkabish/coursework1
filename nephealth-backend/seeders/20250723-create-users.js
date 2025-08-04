const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Hash password for all users
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Create users with different roles
    const users = [
      // Admin Users
      {
        id: uuidv4(),
        email: 'admin@nephealth.com',
        password: hashedPassword,
        firstName: 'System',
        lastName: 'Administrator',
        role: 'admin',
        phone: '+1234567890',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'admin.john@nephealth.com',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Admin',
        role: 'admin',
        phone: '+1234567891',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },

      // Doctor Users
      {
        id: uuidv4(),
        email: 'dr.smith@nephealth.com',
        password: hashedPassword,
        firstName: 'Michael',
        lastName: 'Smith',
        role: 'doctor',
        phone: '+1234567892',
        specialization: 'Cardiology',
        licenseNumber: 'DOC-001-2024',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'dr.johnson@nephealth.com',
        password: hashedPassword,
        firstName: 'Emily',
        lastName: 'Johnson',
        role: 'doctor',
        phone: '+1234567893',
        specialization: 'Pediatrics',
        licenseNumber: 'DOC-002-2024',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'dr.williams@nephealth.com',
        password: hashedPassword,
        firstName: 'Robert',
        lastName: 'Williams',
        role: 'doctor',
        phone: '+1234567894',
        specialization: 'Orthopedics',
        licenseNumber: 'DOC-003-2024',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'dr.brown@nephealth.com',
        password: hashedPassword,
        firstName: 'Sarah',
        lastName: 'Brown',
        role: 'doctor',
        phone: '+1234567895',
        specialization: 'Dermatology',
        licenseNumber: 'DOC-004-2024',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'dr.davis@nephealth.com',
        password: hashedPassword,
        firstName: 'David',
        lastName: 'Davis',
        role: 'doctor',
        phone: '+1234567896',
        specialization: 'Neurology',
        licenseNumber: 'DOC-005-2024',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },

      // Receptionist Users
      {
        id: uuidv4(),
        email: 'reception.mary@nephealth.com',
        password: hashedPassword,
        firstName: 'Mary',
        lastName: 'Thompson',
        role: 'receptionist',
        phone: '+1234567897',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'reception.lisa@nephealth.com',
        password: hashedPassword,
        firstName: 'Lisa',
        lastName: 'Anderson',
        role: 'receptionist',
        phone: '+1234567898',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'reception.jennifer@nephealth.com',
        password: hashedPassword,
        firstName: 'Jennifer',
        lastName: 'Wilson',
        role: 'receptionist',
        phone: '+1234567899',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },

      // Patient Users
      {
        id: uuidv4(),
        email: 'patient.james@email.com',
        password: hashedPassword,
        firstName: 'James',
        lastName: 'Miller',
        role: 'patient',
        phone: '+1234567810',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.patricia@email.com',
        password: hashedPassword,
        firstName: 'Patricia',
        lastName: 'Moore',
        role: 'patient',
        phone: '+1234567811',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.richard@email.com',
        password: hashedPassword,
        firstName: 'Richard',
        lastName: 'Taylor',
        role: 'patient',
        phone: '+1234567812',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.linda@email.com',
        password: hashedPassword,
        firstName: 'Linda',
        lastName: 'Jackson',
        role: 'patient',
        phone: '+1234567813',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.william@email.com',
        password: hashedPassword,
        firstName: 'William',
        lastName: 'White',
        role: 'patient',
        phone: '+1234567814',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.barbara@email.com',
        password: hashedPassword,
        firstName: 'Barbara',
        lastName: 'Harris',
        role: 'patient',
        phone: '+1234567815',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.charles@email.com',
        password: hashedPassword,
        firstName: 'Charles',
        lastName: 'Martin',
        role: 'patient',
        phone: '+1234567816',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: uuidv4(),
        email: 'patient.susan@email.com',
        password: hashedPassword,
        firstName: 'Susan',
        lastName: 'Garcia',
        role: 'patient',
        phone: '+1234567817',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    ];

    // Insert users
    await queryInterface.bulkInsert('users', users, {});

    console.log('✅ Users seeded successfully!');
    console.log('📝 Default credentials:');
    console.log('   Password for all users: password123');
    console.log('');
    console.log('🔑 Test Accounts:');
    console.log('   Admin: admin@nephealth.com');
    console.log('   Doctor: dr.smith@nephealth.com');
    console.log('   Receptionist: reception.mary@nephealth.com');
    console.log('   Patient: patient.james@email.com');
  },

  down: async (queryInterface, Sequelize) => {
    // Remove all seeded users
    await queryInterface.bulkDelete('users', {
      email: {
        [Sequelize.Op.in]: [
          // Admin emails
          'admin@nephealth.com',
          'admin.john@nephealth.com',
          
          // Doctor emails
          'dr.smith@nephealth.com',
          'dr.johnson@nephealth.com',
          'dr.williams@nephealth.com',
          'dr.brown@nephealth.com',
          'dr.davis@nephealth.com',
          
          // Receptionist emails
          'reception.mary@nephealth.com',
          'reception.lisa@nephealth.com',
          'reception.jennifer@nephealth.com',
          
          // Patient emails
          'patient.james@email.com',
          'patient.patricia@email.com',
          'patient.richard@email.com',
          'patient.linda@email.com',
          'patient.william@email.com',
          'patient.barbara@email.com',
          'patient.charles@email.com',
          'patient.susan@email.com'
        ]
      }
    }, {});

    console.log('🗑️ Users seeder rolled back successfully!');
  }
};
