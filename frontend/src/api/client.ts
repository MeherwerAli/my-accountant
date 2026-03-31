import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const api = axios.create({ 
  baseURL: API_URL,
  withCredentials: true 
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      if (refreshing) return Promise.reject(error);
      original._retry = true;
      refreshing = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        refreshing = false;
        return Promise.reject(error);
      }
      try {
        const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        localStorage.setItem('accessToken', res.data.accessToken);
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${res.data.accessToken}`;
        refreshing = false;
        return api(original);
      } catch (err) {
        refreshing = false;
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        return Promise.reject(err);
      }
    }
    return Promise.reject(error);
  }
);
