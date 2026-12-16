import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { session } from '../api/index.js';
import { apiSlice, useLoginMutation, useLogoutMutation, useRegisterMutation } from '../api/apiSlice.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.loggedIn ? session.user : null));
  const dispatch = useDispatch();
  const [loginRequest] = useLoginMutation();
  const [registerRequest] = useRegisterMutation();
  const [logoutRequest] = useLogoutMutation();
  // Drops every cached response so one user never sees another user's data.
  const clearCache = useCallback(() => dispatch(apiSlice.util.resetApiState()), [dispatch]);

  useEffect(() => {
    // The API client clears the session when a refresh fails.
    const onExpired = () => {
      clearCache();
      setUser(null);
    };
    // Keeps tabs in sync: logging out or in on one tab updates the others.
    const onStorage = (event) => {
      if (event.key === 'ip.access' || event.key === 'ip.user' || event.key === null) {
        clearCache();
        setUser(session.loggedIn ? session.user : null);
      }
    };
    window.addEventListener('auth:expired', onExpired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:expired', onExpired);
      window.removeEventListener('storage', onStorage);
    };
  }, [clearCache]);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials).unwrap();
    clearCache();
    session.save(data);
    setUser(data.user);
  }, [loginRequest, clearCache]);

  const register = useCallback(async (details) => {
    const data = await registerRequest(details).unwrap();
    clearCache();
    session.save(data);
    setUser(data.user);
  }, [registerRequest, clearCache]);

  const logout = useCallback(async () => {
    try {
      await logoutRequest().unwrap();
    } catch {
      /* logging out locally is enough */
    }
    session.clear();
    clearCache();
    setUser(null);
  }, [logoutRequest, clearCache]);

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
