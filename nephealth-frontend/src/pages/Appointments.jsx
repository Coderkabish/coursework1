import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import toast from 'react-hot-toast';

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [formData, setFormData] = useState({
    patientId: '',
    doctorId: '',
    appointmentDate: '',
    appointmentTime: '',
    type: 'consultation',
    reason: '',
    duration: 30
  });

  useEffect(() => {
    fetchAppointments();
    if (user?.role !== 'patient') {
      fetchDoctors();
    }
  }, [user]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await api.getAppointments();
      setAppointments(response.appointments || []);
    } catch (error) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await api.getDoctors();
      setDoctors(response.doctors || []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      toast.error('Failed to load doctors');
    }
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    try {
      // For patients, use their own patient ID
      if (user.role === 'patient' && user.patientId) {
        formData.patientId = user.patientId;
      }

      const response = await api.createAppointment(formData);
      toast.success('Appointment created successfully');
      setShowAddForm(false);
      resetForm();
      fetchAppointments();
    } catch (error) {
      console.error('Error creating appointment:', error);
      toast.error(error.message || 'Failed to create appointment');
    }
  };

  const handleConfirmAppointment = async (appointmentId) => {
    try {
      await api.confirmAppointment(appointmentId);
      toast.success('Appointment confirmed');
      fetchAppointments();
    } catch (error) {
      console.error('Error confirming appointment:', error);
      toast.error('Failed to confirm appointment');
    }
  };

  const handleCancelAppointment = async (appointmentId, reason = 'Cancelled by user') => {
    try {
      await api.cancelAppointment(appointmentId, reason);
      toast.success('Appointment cancelled');
      fetchAppointments();
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      toast.error('Failed to cancel appointment');
    }
  };

  const handleCompleteAppointment = async (appointmentId) => {
    try {
      await api.completeAppointment(appointmentId);
      toast.success('Appointment marked as completed');
      fetchAppointments();
    } catch (error) {
      console.error('Error completing appointment:', error);
      toast.error('Failed to complete appointment');
    }
  };

  const resetForm = () => {
    setFormData({
      patientId: '',
      doctorId: '',
      appointmentDate: '',
      appointmentTime: '',
      type: 'consultation',
      reason: '',
      duration: 30
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'no-show':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString.slice(0, 5); // HH:MM format
  };

  const canPerformAction = (appointment, action) => {
    switch (action) {
      case 'confirm':
        return (user.role === 'receptionist' || user.role === 'doctor' || user.role === 'admin') && 
               appointment.status === 'pending';
      case 'cancel':
        return appointment.status === 'pending' || appointment.status === 'confirmed';
      case 'complete':
        return user.role === 'doctor' && appointment.status === 'confirmed';
      case 'edit':
        return (user.role === 'doctor' || user.role === 'receptionist' || user.role === 'admin') && 
               (appointment.status === 'pending' || appointment.status === 'confirmed');
      default:
        return false;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Appointments</h1>
          {(user.role === 'patient' || user.role === 'receptionist' || user.role === 'admin') && (
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition duration-200"
            >
              Schedule Appointment
            </button>
          )}
        </div>

        {/* Appointment Form Modal */}
        {showAddForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Schedule New Appointment</h3>
                <form onSubmit={handleCreateAppointment} className="space-y-4">
                  {user.role !== 'patient' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Patient ID</label>
                      <input
                        type="text"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                        value={formData.patientId}
                        onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                        placeholder="Enter patient UUID"
                      />
                    </div>
                  )}
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Doctor</label>
                    <select
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      value={formData.doctorId}
                      onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                    >
                      <option value="">Select a doctor</option>
                      {doctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          Dr. {doctor.firstName} {doctor.lastName} - {doctor.specialization}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Date</label>
                    <input
                      type="date"
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      value={formData.appointmentDate}
                      onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Time</label>
                    <input
                      type="time"
                      required
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      value={formData.appointmentTime}
                      onChange={(e) => setFormData({ ...formData, appointmentTime: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Type</label>
                    <select
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      <option value="consultation">Consultation</option>
                      <option value="follow-up">Follow-up</option>
                      <option value="checkup">Check-up</option>
                      <option value="emergency">Emergency</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
                    <select
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                    >
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={45}>45 minutes</option>
                      <option value={60}>1 hour</option>
                      <option value={90}>1.5 hours</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Reason (Optional)</label>
                    <textarea
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2"
                      rows={3}
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      placeholder="Describe the reason for this appointment..."
                    />
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        resetForm();
                      }}
                      className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                    >
                      Schedule Appointment
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Appointments Grid */}
        {appointments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {appointment.Patient ? 
                      `${appointment.Patient.firstName} ${appointment.Patient.lastName}` : 
                      'Patient Info N/A'
                    }
                  </h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                    {appointment.status}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm text-gray-600">
                  <p><span className="font-medium">Appointment #:</span> {appointment.appointmentNumber}</p>
                  <p><span className="font-medium">Doctor:</span> {
                    appointment.Doctor ? 
                      `Dr. ${appointment.Doctor.firstName} ${appointment.Doctor.lastName}` : 
                      'Doctor Info N/A'
                  }</p>
                  <p><span className="font-medium">Date:</span> {formatDate(appointment.appointmentDate)}</p>
                  <p><span className="font-medium">Time:</span> {formatTime(appointment.appointmentTime)}</p>
                  <p><span className="font-medium">Type:</span> {appointment.type}</p>
                  <p><span className="font-medium">Duration:</span> {appointment.duration} minutes</p>
                  {appointment.reason && (
                    <p><span className="font-medium">Reason:</span> {appointment.reason}</p>
                  )}
                </div>
                
                <div className="mt-4 flex flex-wrap gap-2">
                  {canPerformAction(appointment, 'confirm') && (
                    <button 
                      onClick={() => handleConfirmAppointment(appointment.id)}
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-3 rounded text-sm transition duration-200"
                    >
                      Confirm
                    </button>
                  )}
                  
                  {canPerformAction(appointment, 'complete') && (
                    <button 
                      onClick={() => handleCompleteAppointment(appointment.id)}
                      className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-3 rounded text-sm transition duration-200"
                    >
                      Complete
                    </button>
                  )}
                  
                  {canPerformAction(appointment, 'cancel') && (
                    <button 
                      onClick={() => handleCancelAppointment(appointment.id)}
                      className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-3 rounded text-sm transition duration-200"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">No appointments found</p>
            {(user.role === 'patient' || user.role === 'receptionist' || user.role === 'admin') && (
              <button
                onClick={() => setShowAddForm(true)}
                className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition duration-200"
              >
                Schedule Your First Appointment
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Appointments;
