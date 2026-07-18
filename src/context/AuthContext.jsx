// src/context/AuthContext.jsx
// ─── JWT-based auth context with role awareness ──────────────────────────────

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [role, setRole] = useState(() => localStorage.getItem('role') || null);
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('accessToken') || null);

  const isAuthenticated = Boolean(accessToken && user);

  // ── Persist state to localStorage on every change ──────────────────────
  useEffect(() => {
    if (user) localStorage.setItem('user', JSON.stringify(user));
    else localStorage.removeItem('user');
  }, [user]);

  useEffect(() => {
    if (role) localStorage.setItem('role', role);
    else localStorage.removeItem('role');
  }, [role]);

  useEffect(() => {
    if (accessToken) localStorage.setItem('accessToken', accessToken);
    else localStorage.removeItem('accessToken');
  }, [accessToken]);

  // ── Login ───────────────────────────────────────────────────────────────
  const login = useCallback(async (roleType, credentials) => {
    const loginFn =
      roleType === 'student' ? authService.studentLogin : authService.companyLogin;

    const { data, error } = await loginFn(credentials);
    if (error) return { error };

    const { accessToken: at, refreshToken: rt, user: u } = data.data;
    localStorage.setItem('accessToken', at);
    localStorage.setItem('refreshToken', rt);
    setAccessToken(at);
    setUser(u);
    setRole(roleType);
    return { data };
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    authService.logout().catch(() => {});
    localStorage.clear();
    setUser(null);
    setRole(null);
    setAccessToken(null);
  }, []);

  // ── Update local user state (e.g. after profile edit) ───────────────────
  const updateUser = useCallback((updates) => {
    setUser((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  }, []);

  const value = {
    user,
    role,
    accessToken,
    isAuthenticated,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
