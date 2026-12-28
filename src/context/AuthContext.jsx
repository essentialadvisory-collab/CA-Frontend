import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  authApi,
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from '../lib/api';

const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  switch (role?.toLowerCase()) {
    case 'business':
      return '/business/dashboard';
    case 'professional':
      return '/professional/dashboard';
    case 'admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setLoading(false);
      return null;
    }

    try {
      const data = await authApi.getMe();
      setUser(data.user);
      setStoredSession(currentToken, data.user);
      return data.user;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (getStoredToken()) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async ({ email, password, expected_role }) => {
    const data = await authApi.login({ email, password, expected_role });
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const googleLogin = useCallback(async ({ access_token, expected_role, consent_accepted }) => {
    const data = await authApi.googleLogin({ access_token, expected_role, consent_accepted });
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const switchRole = useCallback(async (mode) => {
    const data = await authApi.switchRole(mode);
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user),
    login,
    register,
    googleLogin,
    switchRole,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
