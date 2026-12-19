import axios from 'axios';

// One pre-configured Axios instance used by the whole app.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Before every request: attach the saved JWT so protected routes accept us.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// After every response: a 401 while we have a token means it expired or is
// invalid, so log out. AuthContext listens for the 'auth:logout' event.
// (A 401 from the login form itself has no saved token, so it just shows the error.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

// Turn any request error into one readable sentence for the UI.
export function getErrorMessage(error) {
  const data = error.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((e) => e.message).join('. ');
  }
  if (data?.message) {
    return data.message;
  }
  if (!error.response) {
    return 'Cannot reach the server. Please check that the API is running.';
  }
  return 'Something went wrong. Please try again.';
}

export default api;
