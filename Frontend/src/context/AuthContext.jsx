import { createContext, useContext, useEffect, useState } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('subtrack_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('subtrack_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('subtrack_token')));

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getMe();
        const freshUser = res.data.data.user;
        setUser(freshUser);
        localStorage.setItem('subtrack_user', JSON.stringify(freshUser));
      } catch {
        setToken(null);
        setUser(null);
        localStorage.removeItem('subtrack_token');
        localStorage.removeItem('subtrack_user');
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token]);

  const saveSession = (userData, jwtToken) => {
    localStorage.setItem('subtrack_token', jwtToken);
    localStorage.setItem('subtrack_user', JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
  };

  const login = async (credentials) => {
    const res = await authAPI.login(credentials);
    const { user: userData, token: jwtToken } = res.data.data;
    saveSession(userData, jwtToken);
    return userData;
  };

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    const { user: userData, token: jwtToken } = res.data.data;
    saveSession(userData, jwtToken);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('subtrack_token');
    localStorage.removeItem('subtrack_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
};
