const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Get doctor and patient user IDs
    const doctors = await queryInterface.sequelize.query(
      `SELECT id, firstName, lastName FROM users WHERE role = 'doctor' AND isActive = true LIMIT 5`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    const patientUsers = await queryInterface.sequelize.query(
      `SELECT id, firstName, lastName, email FROM users WHERE role = 'patient' AND isActive = true`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (doctors.length === 0 || patientUsers.length === 0) {
      console.log('⚠️ No doctors or patient users found. Please seed users first.');
      return;
    }

    const patients = [];
    
    // Create patient records for each patient user
    patientUsers.forEach((patientUser, index) => {
      // Assign doctors in round-robin fashion
      const assignedDoctor = doctors[index % doctors.length];
      
      patients.push({
        id: uuidv4(),
        patientId: `PAT-${String(index + 1).padStart(6, '0')}`,
        firstName: patientUser.firstName,
        lastName: patientUser.lastName,
        email: patientUser.email,
        phone: `+123456781${index}`,
        dateOfBirth: new Date(1980 + (index % 25), index % 12, (index % 28) + 1), // Random dates
        gender: index % 2 === 0 ? 'male' : 'female',
        address: `${(index + 1) * 100} Main Street, City, State`,
        bloodType: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'][index % 8],
        emergencyContact: `Emergency Contact ${index + 1}`,
        doctorId: assignedDoctor.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    // Insert patient data
    await queryInterface.bulkInsert('patients', patients, {});

    console.log('✅ Patient records seeded successfully!');
    console.log(`👥 Created ${patients.length} patient records`);
    console.log('🏥 Patients assigned to doctors:');
    doctors.forEach(doctor => {
      const assignedPatients = patients.filter(p => p.doctorId === doctor.id);
      console.log(`   Dr. ${doctor.firstName} ${doctor.lastName}: ${assignedPatients.length} patients`);
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove all seeded patients
    await queryInterface.bulkDelete('patients', {
      patientId: {
        [Sequelize.Op.like]: 'PAT-%'
      }
    }, {});
    console.log('🗑️ Patient records seeder rolled back successfully!');
  }
};
