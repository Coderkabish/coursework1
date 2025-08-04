const { Patient, User } = require('./models');
const { createTestUser, createPatientData } = require('./tests/helpers');

async function debugPatient() {
  try {
    console.log('Creating test user...');
    const doctor = await createTestUser('doctor');
    console.log('Doctor created:', doctor.user.id);

    console.log('Creating patient data...');
    const patientData = createPatientData();
    console.log('Patient data:', JSON.stringify(patientData, null, 2));

    console.log('Attempting to create patient...');
    const patient = await Patient.create({
      ...patientData,
      doctorId: doctor.user.id
    });
    console.log('Patient created successfully:', patient.id);
  } catch (error) {
    console.error('Error creating patient:', error);
    console.error('SQL:', error.sql);
    console.error('Original error:', error.original);
  }
}

debugPatient();
