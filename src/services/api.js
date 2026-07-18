// src/services/api.js
// ─── Axios instance + all API endpoint functions ────────────────────────────

import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach access token ────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor: handle 401 with refresh token retry ───────────────
let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => (error ? prom.reject(error) : prom.resolve(token)));
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        isRefreshing = false;
        localStorage.clear();
        window.location.href = '/';
        return Promise.reject(error);
      }

      try {
        const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        const { accessToken } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
        processQueue(null, accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        localStorage.clear();
        window.location.href = '/';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ─── Helpers ─────────────────────────────────────────────────────────────────
function extractError(err) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    'Something went wrong'
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// AUTH SERVICE
// ═══════════════════════════════════════════════════════════════════════════
export const authService = {
  async studentRegister(data) {
    try {
      const res = await api.post('/auth/student/register', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async studentLogin(data) {
    try {
      const res = await api.post('/auth/student/login', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async companyRegister(data) {
    try {
      const res = await api.post('/auth/company/register', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async companyLogin(data) {
    try {
      const res = await api.post('/auth/company/login', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async sendOTP(email) {
    try {
      const res = await api.post('/auth/send-otp', { email });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async verifyOTP(email, otp) {
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async refreshToken(refreshToken) {
    try {
      const res = await api.post('/auth/refresh', { refreshToken });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async logout() {
    try {
      const res = await api.post('/auth/logout');
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// STUDENT SERVICE
// ═══════════════════════════════════════════════════════════════════════════
export const studentService = {
  async getProfile() {
    try {
      const res = await api.get('/student/profile');
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async updateProfile(data) {
    try {
      const res = await api.put('/student/profile', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async deleteProfile() {
    try {
      const res = await api.delete('/student/profile');
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// JOB SERVICE (Student view)
// ═══════════════════════════════════════════════════════════════════════════
export const jobService = {
  async getListings(params = {}) {
    try {
      const res = await api.get('/listings', { params });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async getListing(id) {
    try {
      const res = await api.get(`/listings/${id}`);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async applyToJob(listingId, coverLetter = '') {
    try {
      const res = await api.post(`/listings/${listingId}/apply`, { coverLetter });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async getMyApplications(params = {}) {
    try {
      const res = await api.get('/student/applications', { params });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async withdrawApplication(applicationId) {
    try {
      const res = await api.delete(`/student/applications/${applicationId}`);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// COMPANY SERVICE
// ═══════════════════════════════════════════════════════════════════════════
export const companyService = {
  async getProfile() {
    try {
      const res = await api.get('/company/profile');
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async createJob(data) {
    try {
      const res = await api.post('/company/listings', data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async updateJob(id, data) {
    try {
      const res = await api.put(`/company/listings/${id}`, data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async getMyJobs(params = {}) {
    try {
      const res = await api.get('/company/listings', { params });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async getApplicants(listingId, params = {}) {
    try {
      const res = await api.get(`/company/listings/${listingId}/applicants`, { params });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async updateApplicationStatus(applicationId, status) {
    try {
      const res = await api.patch(`/company/applications/${applicationId}/status`, { status });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async bulkUpdateStatus(listingId, data) {
    try {
      const res = await api.patch(`/company/listings/${listingId}/applications/bulk-status`, data);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION SERVICE
// ═══════════════════════════════════════════════════════════════════════════
export const notificationService = {
  async getNotifications(params = {}) {
    try {
      const res = await api.get('/notifications', { params });
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async markRead(id) {
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },

  async markAllRead() {
    try {
      const res = await api.patch('/notifications/read-all');
      return { data: res.data };
    } catch (err) {
      return { error: extractError(err) };
    }
  },
};

export default api;
