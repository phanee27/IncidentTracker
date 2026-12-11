import axios from 'axios';

// In production Express serves this React app, so the API is on the same
// origin ("/api"). In development the API runs on its own port.
const baseURL = import.meta.env.PROD
  ? '/api'
  : import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// One Axios instance for the whole app.
// withCredentials sends the HttpOnly auth cookie with every request.
const api = axios.create({
  baseURL,
  withCredentials: true,
});

// If the session expires while the user is working, tell AuthContext.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthCall = url.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
