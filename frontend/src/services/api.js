import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('securecode_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/register', '/'].includes(currentPath)) {
        localStorage.removeItem('securecode_token');
        localStorage.removeItem('securecode_user');
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data)
};

export const scanAPI = {
  analyzeCode: (data) => api.post('/scans/analyze', data),
  uploadFile: (formData) =>
    api.post('/scans/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  analyzeGitHub: (data) => api.post('/scans/github', data),
  getScans: (params) => api.get('/scans', { params }),
  getScanById: (id) => api.get(`/scans/${id}`),
  deleteScan: (id) => api.delete(`/scans/${id}`),
  getDashboardStats: () => api.get('/scans/dashboard-stats'),
  compareScans: (firstId, secondId) => api.get('/scans/compare', { params: { firstId, secondId } })
};

export const reportAPI = {
  getSummary: (id) => api.get(`/reports/${id}`),
  downloadPdf: (id) =>
    api.get(`/reports/${id}/pdf`, {
      responseType: 'blob'
    })
};

export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  listUsers: () => api.get('/admin/users'),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data)
};

export default api;

