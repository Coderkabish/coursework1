const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Get doctors and patients
    const doctors = await queryInterface.sequelize.query(
      `SELECT id, firstName, lastName FROM users WHERE role = 'doctor' AND isActive = true LIMIT 3`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    const patients = await queryInterface.sequelize.query(
      `SELECT id FROM patients LIMIT 5`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    // If no patients exist, create some mock patient records for appointments
    if (patients.length === 0) {
      console.log('⚠️ No patients found. Creating mock patient records...');
      
      const patientUsers = await queryInterface.sequelize.query(
        `SELECT id, firstName, lastName, email FROM users WHERE role = 'patient' LIMIT 5`,
        { type: Sequelize.QueryTypes.SELECT }
      );

      if (patientUsers.length === 0) {
        console.log('⚠️ No patient users found. Please seed users first.');
        return;
      }

      // Create simple patient records
      const mockPatients = patientUsers.map((user, index) => ({
        id: uuidv4(),
        patientId: `PAT-${String(index + 1).padStart(6, '0')}`,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: `+123456781${index}`,
        dateOfBirth: '1990-01-01',
        gender: 'male',
        doctorId: doctors[index % doctors.length]?.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

      await queryInterface.bulkInsert('patients', mockPatients, {});
      console.log(`✅ Created ${mockPatients.length} mock patient records`);
    }

    // Get updated patient list
    const allPatients = await queryInterface.sequelize.query(
      `SELECT id FROM patients LIMIT 10`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    if (doctors.length === 0 || allPatients.length === 0) {
      console.log('⚠️ No doctors or patients found. Please seed users and patients first.');
      return;
    }

    const appointments = [];
    const today = new Date();
    
    // Create appointments for the next 7 days
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const appointmentDate = new Date(today);
      appointmentDate.setDate(today.getDate() + dayOffset);
      
      // Skip weekends for demo
      if (appointmentDate.getDay() === 0 || appointmentDate.getDay() === 6) continue;
      
      const dateString = appointmentDate.toISOString().split('T')[0];
      
      // Create 2-3 appointments per day per doctor
      doctors.forEach((doctor, doctorIndex) => {
        const appointmentsPerDay = 2 + (dayOffset % 2); // 2-3 appointments
        
        for (let i = 0; i < appointmentsPerDay; i++) {
          const patient = allPatients[(doctorIndex * appointmentsPerDay + i) % allPatients.length];
          const hour = 9 + (i * 2); // 9 AM, 11 AM, 1 PM
          const time = `${hour.toString().padStart(2, '0')}:00:00`;
          
          appointments.push({
            id: uuidv4(),
            appointmentNumber: `APT-${String(appointments.length + 1).padStart(6, '0')}`,
            patientId: patient.id,
            doctorId: doctor.id,
            appointmentDate: dateString,
            appointmentTime: time,
            duration: 30,
            type: ['consultation', 'follow-up', 'checkup'][i % 3],
            status: ['pending', 'confirmed'][dayOffset < 2 ? 0 : 1], // First 2 days pending, others confirmed
            reason: `${['General consultation', 'Follow-up visit', 'Regular checkup'][i % 3]} with Dr. ${doctor.firstName} ${doctor.lastName}`,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      });
    }

    // Insert appointment data
    await queryInterface.bulkInsert('appointments', appointments, {});

    console.log('✅ Sample appointments seeded successfully!');
    console.log(`📅 Created ${appointments.length} appointments for video demonstration`);
    console.log('🏥 Appointments distribution:');
    doctors.forEach(doctor => {
      const doctorAppointments = appointments.filter(a => a.doctorId === doctor.id);
      console.log(`   Dr. ${doctor.firstName} ${doctor.lastName}: ${doctorAppointments.length} appointments`);
    });
    console.log('📋 Status distribution:');
    const pending = appointments.filter(a => a.status === 'pending').length;
    const confirmed = appointments.filter(a => a.status === 'confirmed').length;
    console.log(`   Pending: ${pending} | Confirmed: ${confirmed}`);
  },

  down: async (queryInterface, Sequelize) => {
    // Remove all seeded appointments
    await queryInterface.bulkDelete('appointments', {
      appointmentNumber: {
        [Sequelize.Op.like]: 'APT-%'
      }
    }, {});
    console.log('🗑️ Sample appointments seeder rolled back successfully!');
  }
};
