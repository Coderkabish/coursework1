require('dotenv').config();

class SMSService {
  constructor() {
    this.enabled = process.env.SMS_ENABLED === 'true';
    this.apiKey = process.env.SMS_API_KEY;
  }

  async sendAppointmentReminder(appointment, patient, doctor) {
    try {
      if (!this.enabled) {
        console.log('SMS service is disabled. Simulating SMS reminder...');
        console.log(`SMS Reminder sent to ${patient.phone}:`);
        console.log(`Hi ${patient.firstName}, reminder: You have an appointment with Dr. ${doctor.firstName} ${doctor.lastName} tomorrow at ${appointment.appointmentTime}. Nephealth`);
        return { success: true, messageId: 'mock_' + Date.now(), simulated: true };
      }

      // In a real implementation, you would integrate with an SMS provider like Twilio, AWS SNS, etc.
      const message = `Hi ${patient.firstName}, reminder: You have an appointment with Dr. ${doctor.firstName} ${doctor.lastName} tomorrow at ${appointment.appointmentTime}. If you need to cancel, please call us. - Nephealth`;

      // Mock API call
      const response = await this.simulateAPICall({
        to: patient.phone,
        message: message,
        from: 'NEPHEALTH'
      });

      console.log('SMS reminder sent:', response.messageId);
      return { success: true, messageId: response.messageId };
    } catch (error) {
      console.error('SMS sending error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentConfirmation(appointment, patient, doctor) {
    try {
      if (!this.enabled) {
        console.log('SMS service is disabled. Simulating SMS confirmation...');
        console.log(`SMS Confirmation sent to ${patient.phone}:`);
        console.log(`Appointment confirmed! ${appointment.appointmentNumber} on ${appointment.appointmentDate} at ${appointment.appointmentTime} with Dr. ${doctor.firstName} ${doctor.lastName}. Nephealth`);
        return { success: true, messageId: 'mock_' + Date.now(), simulated: true };
      }

      const message = `Appointment confirmed! ${appointment.appointmentNumber} on ${new Date(appointment.appointmentDate).toLocaleDateString()} at ${appointment.appointmentTime} with Dr. ${doctor.firstName} ${doctor.lastName}. - Nephealth`;

      const response = await this.simulateAPICall({
        to: patient.phone,
        message: message,
        from: 'NEPHEALTH'
      });

      console.log('SMS confirmation sent:', response.messageId);
      return { success: true, messageId: response.messageId };
    } catch (error) {
      console.error('SMS confirmation error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentCancellation(appointment, patient, doctor) {
    try {
      if (!this.enabled) {
        console.log('SMS service is disabled. Simulating SMS cancellation...');
        console.log(`SMS Cancellation sent to ${patient.phone}:`);
        console.log(`Your appointment ${appointment.appointmentNumber} on ${appointment.appointmentDate} has been cancelled. Please contact us to reschedule. Nephealth`);
        return { success: true, messageId: 'mock_' + Date.now(), simulated: true };
      }

      const message = `Your appointment ${appointment.appointmentNumber} on ${new Date(appointment.appointmentDate).toLocaleDateString()} has been cancelled. Please contact us to reschedule. - Nephealth`;

      const response = await this.simulateAPICall({
        to: patient.phone,
        message: message,
        from: 'NEPHEALTH'
      });

      console.log('SMS cancellation sent:', response.messageId);
      return { success: true, messageId: response.messageId };
    } catch (error) {
      console.error('SMS cancellation error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendOTP(phone, otp) {
    try {
      if (!this.enabled) {
        console.log('SMS service is disabled. Simulating OTP SMS...');
        console.log(`OTP SMS sent to ${phone}: Your Nephealth verification code is: ${otp}`);
        return { success: true, messageId: 'mock_' + Date.now(), simulated: true };
      }

      const message = `Your Nephealth verification code is: ${otp}. This code will expire in 10 minutes. Do not share this code with anyone.`;

      const response = await this.simulateAPICall({
        to: phone,
        message: message,
        from: 'NEPHEALTH'
      });

      console.log('OTP SMS sent:', response.messageId);
      return { success: true, messageId: response.messageId };
    } catch (error) {
      console.error('OTP SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  // Mock API call to simulate SMS provider
  async simulateAPICall(smsData) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simulate API response
        if (Math.random() > 0.1) { // 90% success rate
          resolve({
            messageId: 'sms_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            status: 'sent',
            to: smsData.to,
            from: smsData.from,
            timestamp: new Date().toISOString()
          });
        } else {
          reject(new Error('SMS API simulation error'));
        }
      }, 1000); // Simulate network delay
    });
  }

  // Real implementation would look like this for Twilio:
  /*
  async sendSMS(to, message) {
    const client = require('twilio')(this.accountSid, this.authToken);
    
    try {
      const response = await client.messages.create({
        body: message,
        from: this.twilioPhoneNumber,
        to: to
      });
      
      return { success: true, messageId: response.sid };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
  */
}

module.exports = new SMSService();
