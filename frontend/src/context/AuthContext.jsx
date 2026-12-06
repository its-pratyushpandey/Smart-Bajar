import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { http, setAuthTokenGetter, setUnauthorizedHandler } from '../lib/api.js';
import { connectSocket, disconnectSocket } from '../lib/socket.js';

const ACCESS_KEY = 'sm_access_token';
const REFRESH_KEY = 'sm_refresh_token';

const AuthContext = createContext(null);

setAuthTokenGetter(() => localStorage.getItem(ACCESS_KEY));

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loyalty, setLoyalty] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistTokens = (accessToken, refreshToken) => {
    if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  };

  const clearSession = useCallback(() => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    disconnectSocket();
    setUser(null);
    setLoyalty(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      // Avoid nuking session on the initial /me check race
      if (localStorage.getItem(ACCESS_KEY)) {
        // keep token; context fetcher will handle
      }
    });
  }, []);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem(ACCESS_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await http.get('/auth/me');
      setUser(res.data.user);
      setLoyalty(res.data.loyalty || null);
      connectSocket(token);
    } catch (err) {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = useCallback(async (email, password) => {
    const res = await http.post('/auth/login', { email, password });
    persistTokens(res.data.accessToken, res.data.refreshToken);
    connectSocket(res.data.accessToken);
    setUser(res.data.user);
    setLoyalty(res.data.loyalty || null);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await http.post('/auth/register', payload);
    persistTokens(res.data.accessToken, res.data.refreshToken);
    connectSocket(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => clearSession(), [clearSession]);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loyalty,
      loading,
      isAuthenticated: Boolean(user),
      role: user?.role || null,
      login,
      register,
      logout,
      refresh: loadMe,
      updateUser,
      setLoyalty,
    }),
    [user, loyalty, loading, login, register, logout, loadMe, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
