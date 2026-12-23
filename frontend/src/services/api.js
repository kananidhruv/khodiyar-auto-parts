import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token if present
api.interceptors.request.use((config) => {
  const user = localStorage.getItem('kap_user');
  if (user) {
    try {
      const parsed = JSON.parse(user);
      if (parsed?.token) {
        config.headers.Authorization = `Bearer ${parsed.token}`;
      }
    } catch {
      // ignore bad localStorage data
    }
  }
  return config;
});

// Clear stale/invalid JWT sessions (e.g. after database re-seed)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || '';
    const isLoginAttempt = url.includes('/auth/login') || url.includes('/auth/register');
    if (error?.response?.status === 401 && !isLoginAttempt && localStorage.getItem('kap_user')) {
      localStorage.removeItem('kap_user');
      window.dispatchEvent(new Event('kap:logout'));
    }
    return Promise.reject(error);
  }
);

// Helper to extract error message
export const getErrorMessage = (error) => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
};

export default api;
