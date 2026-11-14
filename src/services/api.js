// src/services/api.js
import axios from 'axios';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

if (import.meta.env.PROD) {
  let productionApiUrl;
  try {
    productionApiUrl = new URL(configuredApiBaseUrl);
  } catch {
    throw new Error('VITE_API_BASE_URL must be set to the deployed backend URL.');
  }

  if (
    productionApiUrl.protocol !== 'https:' ||
    ['localhost', '127.0.0.1'].includes(productionApiUrl.hostname)
  ) {
    throw new Error('VITE_API_BASE_URL must use the deployed HTTPS backend URL.');
  }
}

const API_BASE_URL = (
  configuredApiBaseUrl || (import.meta.env.DEV ? 'http://localhost:4500' : '')
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export const getDoctorImageUrl = (image) => {
  if (typeof image !== 'string' || !image.trim()) return '';

  const imagePath = image.trim();
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (!imagePath.startsWith('/')) return '';

  return `${API_BASE_URL}${imagePath}`;
};

const doctorRequestConfig = (data) =>
  typeof FormData !== 'undefined' && data instanceof FormData
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : undefined;

// ✅ Request Interceptor - THIS ADDS THE TOKEN
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.error('❌ Unauthorized - Token invalid or expired');
      localStorage.removeItem('token');
      localStorage.removeItem('user'); 
      localStorage.removeItem('userRole');
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// ============================================================
// AUTH ENDPOINTS
// ============================================================

export const signup = (userData) => api.post('/api/auth/signup', userData);
export const login = (userData) => api.post('/api/auth/login', userData);
export const getProfile = () => api.get('/api/auth/me');

// ============================================================
// USER ENDPOINTS (Admin Only)
// ============================================================

export const getUsers = () => api.get('/api/users');
export const getUserById = (id) => api.get(`/api/users/${id}`);
export const updateUser = (id, userData) => api.put(`/api/users/${id}`, userData);
export const deleteUser = (id) => api.delete(`/api/users/${id}`);

// ============================================================
// DOCTOR ENDPOINTS
// ============================================================

export const getDoctors = () => api.get('/api/doctors');
export const getDoctorById = (id) => api.get(`/api/doctors/${id}`);
export const addDoctor = (doctorData) =>
  api.post('/api/doctors', doctorData, doctorRequestConfig(doctorData));
export const updateDoctor = (id, doctorData) =>
  api.put(`/api/doctors/${id}`, doctorData, doctorRequestConfig(doctorData));
export const deleteDoctor = (id) => api.delete(`/api/doctors/${id}`);
export const recommendDoctors = (symptoms) => api.post('/api/doctors/recommend', { symptoms });

// ============================================================
// APPOINTMENT ENDPOINTS
// ============================================================

export const bookAppointment = (appointmentData) => api.post('/api/appointments', appointmentData);
export const getAppointments = () => api.get('/api/appointments');
export const getAppointmentById = (id) => api.get(`/api/appointments/${id}`);
export const updateAppointment = (id, appointmentData) => api.put(`/api/appointments/${id}`, appointmentData);
export const deleteAppointment = (id) => api.delete(`/api/appointments/${id}`);
export const updateAppointmentStatus = (id, status) => api.patch(`/api/appointments/${id}/status`, { status });

// ============================================================
// MESSAGE ENDPOINTS
// ============================================================

export const sendMessage = (messageData) => api.post('/api/messages', messageData);
export const getMessages = () => api.get('/api/messages');
export const getMessageById = (id) => api.get(`/api/messages/${id}`);
export const updateMessage = (id, messageData) => api.put(`/api/messages/${id}`, messageData);
export const deleteMessage = (id) => api.delete(`/api/messages/${id}`);
export const markMessageRead = (id) => api.patch(`/api/messages/${id}/read`);

// ============================================================
// SYMPTOM ENDPOINTS
// ============================================================

export const analyzeSymptom = (symptomData) => api.post('/api/symptoms/analyze', symptomData);

export default api;