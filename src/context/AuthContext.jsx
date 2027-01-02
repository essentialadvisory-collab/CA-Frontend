import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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

  // The server can end a session at any time (password changed elsewhere, account suspended).
  useEffect(() => {
    const onEnded = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('rightpro:session-ended', onEnded);
    return () => window.removeEventListener('rightpro:session-ended', onEnded);
  }, []);

  // One account per browser: every tab shares the same session in localStorage. When another tab
  // signs in, switches account or signs out, follow it here, so a tab never keeps showing (or
  // acting as) a different account than the one the browser is signed in with.
  const userIdRef = useRef(user?.id ?? null);
  useEffect(() => {
    userIdRef.current = user?.id ?? null;
  }, [user]);
  useEffect(() => {
    const onStorage = (e) => {
      if (e.storageArea !== localStorage) return;
      if (e.key !== null && e.key !== 'rightpro_token' && e.key !== 'rightpro_user') return;
      const nextToken = getStoredToken();
      if (!nextToken) {
        setToken(null);
        setUser(null);
        return;
      }
      const nextUser = getStoredUser();
      if (!nextUser) return; // the user row is written right after the token
      const previousId = userIdRef.current;
      if (previousId && nextUser.id !== previousId) {
        // A different account signed in elsewhere: reload into it instead of mixing two accounts.
        window.location.assign(getDashboardPathForRole(nextUser.role));
        return;
      }
      setToken(nextToken);
      setUser(nextUser);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Password sign-in. With two-step sign-in on, this returns { requires_2fa, challenge }
  // and no session; finish with verifyTwoFactor(challenge, code).
  const login = useCallback(async ({ email, password, expected_role }) => {
    const data = await authApi.login({ email, password, expected_role });
    if (data.requires_2fa) return data;
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const verifyTwoFactor = useCallback(async ({ challenge, code }) => {
    const data = await authApi.verifyTwoFactor({ challenge, code });
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  /** Swap in a fresh token (e.g. after a password change signed out other devices). */
  const replaceToken = useCallback((nextToken) => {
    if (!nextToken) return;
    setStoredSession(nextToken, null);
    setToken(nextToken);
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
    verifyTwoFactor,
    replaceToken,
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
