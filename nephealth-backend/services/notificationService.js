const cron = require('node-cron');
const { Op } = require('sequelize');
const { Appointment, Patient, User } = require('../models');
const emailService = require('./emailService');
const smsService = require('./smsService');

class NotificationService {
  constructor() {
    this.startReminderScheduler();
  }

  startReminderScheduler() {
    // Run every hour to check for appointments that need reminders
    cron.schedule('0 * * * *', async () => {
      console.log('Running appointment reminder check...');
      await this.sendAppointmentReminders();
    });

    console.log('Notification service started - reminder scheduler is running');
  }

  async sendAppointmentReminders() {
    try {
      // Find appointments for tomorrow that haven't received reminders
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = tomorrow.toISOString().split('T')[0];

      const appointmentsNeedingReminders = await Appointment.findAll({
        where: {
          appointmentDate: tomorrowDate,
          status: 'confirmed',
          reminderSent: false
        },
        include: [
          {
            model: Patient,
            as: 'patient',
            attributes: ['firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'doctor',
            attributes: ['firstName', 'lastName', 'specialization']
          }
        ]
      });

      console.log(`Found ${appointmentsNeedingReminders.length} appointments needing reminders`);

      for (const appointment of appointmentsNeedingReminders) {
        try {
          // Send email reminder
          const emailResult = await emailService.sendAppointmentReminder(
            appointment,
            appointment.patient,
            appointment.doctor
          );

          // Send SMS reminder if phone number is available
          let smsResult = { success: true };
          if (appointment.patient.phone) {
            smsResult = await smsService.sendAppointmentReminder(
              appointment,
              appointment.patient,
              appointment.doctor
            );
          }

          // Update reminder status
          if (emailResult.success) {
            await appointment.update({
              reminderSent: true,
              reminderSentAt: new Date()
            });

            console.log(`Reminder sent for appointment ${appointment.appointmentNumber}`);
          }
        } catch (error) {
          console.error(`Failed to send reminder for appointment ${appointment.appointmentNumber}:`, error);
        }
      }
    } catch (error) {
      console.error('Error in sendAppointmentReminders:', error);
    }
  }

  async sendAppointmentConfirmation(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId, {
        include: [
          {
            model: Patient,
            as: 'patient',
            attributes: ['firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'doctor',
            attributes: ['firstName', 'lastName', 'specialization']
          }
        ]
      });

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Send email confirmation
      const emailResult = await emailService.sendAppointmentConfirmation(
        appointment,
        appointment.patient,
        appointment.doctor
      );

      // Send SMS confirmation if phone number is available
      let smsResult = { success: true };
      if (appointment.patient.phone) {
        smsResult = await smsService.sendAppointmentConfirmation(
          appointment,
          appointment.patient,
          appointment.doctor
        );
      }

      return {
        email: emailResult,
        sms: smsResult
      };
    } catch (error) {
      console.error('Error sending appointment confirmation:', error);
      throw error;
    }
  }

  async sendAppointmentCancellation(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId, {
        include: [
          {
            model: Patient,
            as: 'patient',
            attributes: ['firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'doctor',
            attributes: ['firstName', 'lastName', 'specialization']
          }
        ]
      });

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      // Send SMS cancellation if phone number is available
      let smsResult = { success: true };
      if (appointment.patient.phone) {
        smsResult = await smsService.sendAppointmentCancellation(
          appointment,
          appointment.patient,
          appointment.doctor
        );
      }

      return {
        sms: smsResult
      };
    } catch (error) {
      console.error('Error sending appointment cancellation:', error);
      throw error;
    }
  }

  async sendWelcomeNotification(userId) {
    try {
      const user = await User.findByPk(userId, {
        attributes: { exclude: ['password'] }
      });

      if (!user) {
        throw new Error('User not found');
      }

      const emailResult = await emailService.sendWelcomeEmail(user);

      return { email: emailResult };
    } catch (error) {
      console.error('Error sending welcome notification:', error);
      throw error;
    }
  }

  // Manual method to send reminders (for testing or admin use)
  async sendImmediateReminder(appointmentId) {
    try {
      const appointment = await Appointment.findByPk(appointmentId, {
        include: [
          {
            model: Patient,
            as: 'patient',
            attributes: ['firstName', 'lastName', 'email', 'phone']
          },
          {
            model: User,
            as: 'doctor',
            attributes: ['firstName', 'lastName', 'specialization']
          }
        ]
      });

      if (!appointment) {
        throw new Error('Appointment not found');
      }

      const emailResult = await emailService.sendAppointmentReminder(
        appointment,
        appointment.patient,
        appointment.doctor
      );

      let smsResult = { success: true };
      if (appointment.patient.phone) {
        smsResult = await smsService.sendAppointmentReminder(
          appointment,
          appointment.patient,
          appointment.doctor
        );
      }

      // Update reminder status
      await appointment.update({
        reminderSent: true,
        reminderSentAt: new Date()
      });

      return {
        email: emailResult,
        sms: smsResult
      };
    } catch (error) {
      console.error('Error sending immediate reminder:', error);
      throw error;
    }
  }

  // Check for missed appointments (no-shows)
  async checkMissedAppointments() {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      
      const missedAppointments = await Appointment.findAll({
        where: {
          status: 'confirmed',
          appointmentDate: {
            [Op.lt]: now.toISOString().split('T')[0]
          }
        }
      });

      // You could implement logic here to automatically mark appointments as 'no-show'
      // after a certain time has passed
      
      return missedAppointments;
    } catch (error) {
      console.error('Error checking missed appointments:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();
