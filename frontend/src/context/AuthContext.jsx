import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('securecode_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('securecode_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('securecode_token')));

  const persistSession = useCallback((newToken, newUser) => {
    localStorage.setItem('securecode_token', newToken);
    localStorage.setItem('securecode_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('securecode_token');
    localStorage.removeItem('securecode_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const verifyToken = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getProfile();
        if (active && res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem('securecode_user', JSON.stringify(res.data.user));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    verifyToken();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = async (credentials) => {
    const res = await authAPI.login(credentials);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      if (token) await authAPI.logout();
    } catch {
      // Ignore logout API error if token already expired
    } finally {
      clearSession();
    }
  };

  const updateUserLocal = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('securecode_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateUserLocal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

