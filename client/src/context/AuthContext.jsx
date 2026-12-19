import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

// Shares "who is logged in" with every component, without passing props down.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  // While true we are still checking a saved token with the server (first page load).
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  // On first load, if a token was saved earlier, ask the server whose token it is.
  // If it is invalid, the Axios interceptor gets a 401 and fires 'auth:logout'.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.data.user))
      .catch(() => {}) // errors are handled by the interceptor / shown by the pages
      .finally(() => setLoading(false));
  }, []);

  // The Axios interceptor fires this event when the server rejects our token.
  useEffect(() => {
    window.addEventListener('auth:logout', logout);
    return () => window.removeEventListener('auth:logout', logout);
  }, [logout]);

  function saveSession({ token: newToken, user: newUser }) {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(newUser);
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    saveSession(res.data.data);
  }

  async function register(name, email, password) {
    const res = await api.post('/auth/register', { name, email, password });
    saveSession(res.data.data);
  }

  const value = { token, user, loading, login, register, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Small helper hook: const { user, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
