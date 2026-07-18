// src/App.jsx
// ─── Root router ─────────────────────────────────────────────────────────────

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PageLayout from './layouts/PageLayout';

// Public pages
import LandingPage from './pages/public/LandingPage';
import StudentLogin from './pages/public/StudentLogin';
import StudentRegister from './pages/public/StudentRegister';
import CompanyLogin from './pages/public/CompanyLogin';
import CompanyRegister from './pages/public/CompanyRegister';

// Student pages
import StudentDashboard from './pages/student/Dashboard';
import EditProfile from './pages/student/EditProfile';
import JobListings from './pages/student/JobListings';
import MyApplications from './pages/student/MyApplications';
import StudentNotifications from './pages/student/Notifications';

// Company pages
import CompanyDashboard from './pages/company/Dashboard';
import CreateJob from './pages/company/CreateJob';
import MyJobs from './pages/company/MyJobs';
import Applicants from './pages/company/Applicants';
import CompanyNotifications from './pages/company/Notifications';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              fontSize: '14px',
              borderRadius: '10px',
              border: '1px solid #e5e7eb',
            },
          }}
        />
        <Routes>
          {/* ── Public ────────────────────────────────────────────────── */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/student/login" element={<StudentLogin />} />
          <Route path="/student/register" element={<StudentRegister />} />
          <Route path="/company/login" element={<CompanyLogin />} />
          <Route path="/company/register" element={<CompanyRegister />} />

          {/* ── Student (protected) ────────────────────────────────────── */}
          <Route element={<ProtectedRoute requiredRole="student" />}>
            <Route element={<PageLayout />}>
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<EditProfile />} />
              <Route path="/student/jobs" element={<JobListings />} />
              <Route path="/student/applications" element={<MyApplications />} />
              <Route path="/student/notifications" element={<StudentNotifications />} />
            </Route>
          </Route>

          {/* ── Company (protected) ────────────────────────────────────── */}
          <Route element={<ProtectedRoute requiredRole="company" />}>
            <Route element={<PageLayout />}>
              <Route path="/company/dashboard" element={<CompanyDashboard />} />
              <Route path="/company/jobs/create" element={<CreateJob />} />
              <Route path="/company/jobs" element={<MyJobs />} />
              <Route path="/company/applicants/:jobId" element={<Applicants />} />
              <Route path="/company/notifications" element={<CompanyNotifications />} />
            </Route>
          </Route>

          {/* ── Fallback ──────────────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
