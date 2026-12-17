import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://pytech-i2lz.onrender.com/api'
  : 'http://localhost:5000/api';

const API_BASE_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('subtrack_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthEndpoint = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('subtrack_token');
      localStorage.removeItem('subtrack_user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  getMe: () => api.get('/auth/me'),
};

export const plansAPI = {
  getAll: (includeAll = false) => api.get(`/plans${includeAll ? '?all=true' : ''}`),
};

export const paymentsAPI = {
  submit: (payload) => api.post('/payments', payload),
  getMine: () => api.get('/payments/me'),
};

export const subscriptionsAPI = {
  getMine: () => api.get('/subscriptions/me'),
};

export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getPayments: (status) => api.get(`/admin/payments${status ? `?status=${status}` : ''}`),
  approvePayment: (id) => api.patch(`/admin/payments/${id}/approve`),
  rejectPayment: (id, rejectionReason) =>
    api.patch(`/admin/payments/${id}/reject`, { rejectionReason }),
  createPlan: (payload) => api.post('/admin/plans', payload),
  updatePlan: (id, payload) => api.put(`/admin/plans/${id}`, payload),
  deletePlan: (id) => api.delete(`/admin/plans/${id}`),
  getSubscriptions: (status) =>
    api.get(`/admin/subscriptions${status ? `?status=${status}` : ''}`),
  cancelSubscription: (id) => api.patch(`/admin/subscriptions/${id}/cancel`),
  runExpiryCheck: () => api.post('/admin/jobs/run-expiry'),
};

export default api;
