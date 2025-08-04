// API configuration
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// API helper functions
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Add auth token if available
  const token = localStorage.getItem('nephealth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

// Common API endpoints
export const api = {
  // Auth endpoints
  login: (credentials) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  }),
  
  register: (userData) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),

  // User endpoints
  getProfile: () => apiRequest('/users/profile'),
  updateProfile: (data) => apiRequest('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  // Patients endpoints
  getPatients: () => apiRequest('/patients'),
  createPatient: (data) => apiRequest('/patients', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updatePatient: (id, data) => apiRequest(`/patients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deletePatient: (id) => apiRequest(`/patients/${id}`, {
    method: 'DELETE',
  }),

  // Appointments endpoints
  getAppointments: () => apiRequest('/appointments'),
  getAppointment: (id) => apiRequest(`/appointments/${id}`),
  createAppointment: (data) => apiRequest('/appointments', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateAppointment: (id, data) => apiRequest(`/appointments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  confirmAppointment: (id) => apiRequest(`/appointments/${id}/confirm`, {
    method: 'PATCH',
  }),
  cancelAppointment: (id, reason) => apiRequest(`/appointments/${id}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  }),
  completeAppointment: (id) => apiRequest(`/appointments/${id}/complete`, {
    method: 'PATCH',
  }),
  getDoctorAvailability: (doctorId, date) => apiRequest(`/appointments/availability/${doctorId}/${date}`),
  getDoctors: () => apiRequest('/users/doctors/list'),

  // Medical Records endpoints
  getMedicalRecords: () => apiRequest('/medical-records'),
  createMedicalRecord: (data) => apiRequest('/medical-records', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateMedicalRecord: (id, data) => apiRequest(`/medical-records/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteMedicalRecord: (id) => apiRequest(`/medical-records/${id}`, {
    method: 'DELETE',
  }),
};

export default api;
