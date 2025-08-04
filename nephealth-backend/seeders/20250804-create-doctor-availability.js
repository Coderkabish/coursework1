const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Get all doctors from the database
    const doctors = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'doctor' AND isActive = true`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (doctors.length === 0) {
      console.log('⚠️ No doctors found. Please seed users first.');
      return;
    }

    const availabilities = [];
    
    // Create availability schedules for each doctor
    doctors.forEach(doctor => {
      // Monday to Friday: 9 AM to 5 PM
      const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
      weekdays.forEach(day => {
        availabilities.push({
          id: uuidv4(),
          doctorId: doctor.id,
          dayOfWeek: day,
          startTime: '09:00:00',
          endTime: '17:00:00',
          isAvailable: true,
          maxAppointments: 16, // 8 hours * 2 slots per hour
          slotDuration: 30,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      });

      // Saturday: 9 AM to 1 PM (half day)
      availabilities.push({
        id: uuidv4(),
        doctorId: doctor.id,
        dayOfWeek: 'saturday',
        startTime: '09:00:00',
        endTime: '13:00:00',
        isAvailable: true,
        maxAppointments: 8, // 4 hours * 2 slots per hour
        slotDuration: 30,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Sunday: Not available (can be customized per doctor)
      availabilities.push({
        id: uuidv4(),
        doctorId: doctor.id,
        dayOfWeek: 'sunday',
        startTime: '00:00:00',
        endTime: '00:00:00',
        isAvailable: false,
        maxAppointments: 0,
        slotDuration: 30,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    // Insert availability data
    await queryInterface.bulkInsert('doctoravailabilities', availabilities, {});

    console.log('✅ Doctor availability schedules seeded successfully!');
    console.log(`📅 Created schedules for ${doctors.length} doctors`);
    console.log('⏰ Working hours:');
    console.log('   Monday-Friday: 9:00 AM - 5:00 PM');
    console.log('   Saturday: 9:00 AM - 1:00 PM');
    console.log('   Sunday: Not available');
    console.log('   Slot duration: 30 minutes');
  },

  down: async (queryInterface, Sequelize) => {
    // Remove all seeded availability data
    await queryInterface.bulkDelete('doctoravailabilities', {}, {});
    console.log('🗑️ Doctor availability seeder rolled back successfully!');
  }
};
