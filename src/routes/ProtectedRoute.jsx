// src/routes/ProtectedRoute.jsx
// ─── Guards routes by authentication state and role ─────────────────────────

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * @param {string} requiredRole - 'student' | 'company' | undefined (any authenticated)
 */
export default function ProtectedRoute({ requiredRole }) {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    // Redirect each role to their own dashboard
    const home = role === 'company' ? '/company/dashboard' : '/student/dashboard';
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
}
