import axios from 'axios';

// In development → uses proxy in package.json (http://localhost:4000)
// In production  → uses REACT_APP_API_URL env var set in Vercel
const BASE_URL = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api`
  : '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 12000,
});

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('esic_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('esic_token');
      localStorage.removeItem('esic_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
