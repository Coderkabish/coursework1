const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  async sendAppointmentConfirmation(appointment, patient, doctor) {
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: patient.email,
        subject: 'Appointment Confirmation - Nephealth',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Appointment Confirmed</h2>
            <p>Dear ${patient.firstName} ${patient.lastName},</p>
            <p>Your appointment has been confirmed. Here are the details:</p>
            
            <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Appointment Number:</strong> ${appointment.appointmentNumber}</p>
              <p><strong>Date:</strong> ${new Date(appointment.appointmentDate).toLocaleDateString()}</p>
              <p><strong>Time:</strong> ${appointment.appointmentTime}</p>
              <p><strong>Doctor:</strong> Dr. ${doctor.firstName} ${doctor.lastName}</p>
              <p><strong>Specialization:</strong> ${doctor.specialization}</p>
              <p><strong>Duration:</strong> ${appointment.duration} minutes</p>
              ${appointment.reason ? `<p><strong>Reason:</strong> ${appointment.reason}</p>` : ''}
            </div>
            
            <p><strong>Important Notes:</strong></p>
            <ul>
              <li>Please arrive 15 minutes before your appointment time</li>
              <li>Bring a valid ID and insurance card</li>
              <li>If you need to cancel or reschedule, please contact us at least 24 hours in advance</li>
            </ul>
            
            <p>If you have any questions, please contact our clinic.</p>
            <p>Best regards,<br>Nephealth Team</p>
          </div>
        `
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Appointment confirmation email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Email sending error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentReminder(appointment, patient, doctor) {
    try {
      const appointmentDate = new Date(`${appointment.appointmentDate} ${appointment.appointmentTime}`);
      
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: patient.email,
        subject: 'Appointment Reminder - Nephealth',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f59e0b;">Appointment Reminder</h2>
            <p>Dear ${patient.firstName} ${patient.lastName},</p>
            <p>This is a reminder that you have an upcoming appointment tomorrow:</p>
            
            <div style="background-color: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <p><strong>Appointment Number:</strong> ${appointment.appointmentNumber}</p>
              <p><strong>Date:</strong> ${appointmentDate.toLocaleDateString()}</p>
              <p><strong>Time:</strong> ${appointment.appointmentTime}</p>
              <p><strong>Doctor:</strong> Dr. ${doctor.firstName} ${doctor.lastName}</p>
              <p><strong>Specialization:</strong> ${doctor.specialization}</p>
            </div>
            
            <p><strong>Please remember to:</strong></p>
            <ul>
              <li>Arrive 15 minutes early</li>
              <li>Bring your ID and insurance card</li>
              <li>Bring any relevant medical documents</li>
            </ul>
            
            <p>If you need to cancel or reschedule, please contact us immediately.</p>
            <p>Best regards,<br>Nephealth Team</p>
          </div>
        `
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Appointment reminder email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Reminder email sending error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendPasswordResetEmail(user, resetToken) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Password Reset - Nephealth',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ef4444;">Password Reset Request</h2>
            <p>Dear ${user.firstName} ${user.lastName},</p>
            <p>You have requested to reset your password. Click the button below to reset it:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Reset Password
              </a>
            </div>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #6b7280;">${resetUrl}</p>
            
            <p><strong>Important:</strong> This link will expire in 1 hour. If you didn't request this reset, please ignore this email.</p>
            
            <p>Best regards,<br>Nephealth Team</p>
          </div>
        `
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Password reset email error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendWelcomeEmail(user) {
    try {
      const mailOptions = {
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: 'Welcome to Nephealth',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #10b981;">Welcome to Nephealth!</h2>
            <p>Dear ${user.firstName} ${user.lastName},</p>
            <p>Welcome to Nephealth! Your account has been successfully created.</p>
            
            <div style="background-color: #ecfdf5; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Account Details:</strong></p>
              <p><strong>Email:</strong> ${user.email}</p>
              <p><strong>Role:</strong> ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</p>
            </div>
            
            <p>You can now log in to your account and start using our services.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL}/login" style="background-color: #10b981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Login to Your Account
              </a>
            </div>
            
            <p>If you have any questions, please don't hesitate to contact our support team.</p>
            <p>Best regards,<br>Nephealth Team</p>
          </div>
        `
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Welcome email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Welcome email error:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
