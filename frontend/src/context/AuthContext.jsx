import { createContext, useContext, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kap_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) localStorage.setItem('kap_user', JSON.stringify(user));
    else localStorage.removeItem('kap_user');
  }, [user]);

  useEffect(() => {
    const handleForcedLogout = () => setUser(null);
    window.addEventListener('kap:logout', handleForcedLogout);
    return () => window.removeEventListener('kap:logout', handleForcedLogout);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setUser(data);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: getErrorMessage(err) };
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', payload);
      setUser(data);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: getErrorMessage(err) };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('kap_user');
  };

  const refreshProfile = async () => {
    if (!user?.token) return;
    try {
      const { data } = await api.get('/auth/profile');
      setUser((prev) => ({ ...prev, ...data, token: prev?.token }));
    } catch {
      // token may be invalid
    }
  };

  const updateProfile = async (payload) => {
    try {
      const { data } = await api.put('/auth/profile', payload);
      setUser((prev) => ({ ...prev, ...data, token: data.token || prev?.token }));
      return { ok: true, data };
    } catch (err) {
      return { ok: false, message: getErrorMessage(err) };
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, refreshProfile, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
