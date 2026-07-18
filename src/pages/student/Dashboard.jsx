// src/pages/student/Dashboard.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { studentService, jobService, notificationService } from '../../services/api';
import { Briefcase, FileText, Bell, User, CheckCircle, AlertCircle } from 'lucide-react';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [appCount, setAppCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [profileRes, appsRes, notifRes] = await Promise.all([
        studentService.getProfile(),
        jobService.getMyApplications({ limit: 1 }),
        notificationService.getNotifications({ read: false, limit: 1 }),
      ]);
      if (profileRes.data) setProfile(profileRes.data.data);
      if (appsRes.data) setAppCount(appsRes.data.data?.total ?? 0);
      if (notifRes.data) setUnreadCount(notifRes.data.data?.total ?? 0);
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="md" className="text-blue-600" /></div>;

  const completeness = profile?.completenessScore ?? 0;
  const isVerified = profile?.isEmailVerified ?? false;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Welcome */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Welcome back{profile?.name ? `, ${profile.name}` : ''}! 👋
        </h2>
        <p className="text-sm text-gray-500 mt-1">{user?.email}</p>

        {!isVerified && (
          <div className="mt-4 flex items-center gap-2 bg-yellow-50 text-yellow-700 rounded-lg px-4 py-3 text-sm border border-yellow-200">
            <AlertCircle size={16} />
            Your email is not verified. You cannot apply to jobs until you verify.
          </div>
        )}
      </div>

      {/* Profile completeness */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-700">Profile Completeness</h3>
          <span className={`text-sm font-bold ${completeness >= 70 ? 'text-green-600' : completeness >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>
            {completeness}%
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${completeness >= 70 ? 'bg-green-500' : completeness >= 40 ? 'bg-yellow-400' : 'bg-red-400'}`}
            style={{ width: `${completeness}%` }}
          />
        </div>
        {completeness < 70 && (
          <p className="text-xs text-gray-400 mt-2">
            Complete your profile to rank higher in job matches.{' '}
            <Link to="/student/profile" className="text-blue-600 hover:underline">Edit profile →</Link>
          </p>
        )}
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Applications', value: appCount, icon: FileText, to: '/student/applications', color: 'text-blue-600 bg-blue-50' },
          { label: 'Unread Alerts', value: unreadCount, icon: Bell, to: '/student/notifications', color: 'text-yellow-600 bg-yellow-50' },
          { label: 'Job Listings', value: '—', icon: Briefcase, to: '/student/jobs', color: 'text-green-600 bg-green-50' },
        ].map(({ label, value, icon: Icon, to, color }) => (
          <Link key={label} to={to} className="bg-white rounded-xl border border-gray-200 p-4 hover:border-blue-300 hover:shadow-sm transition-all">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>
              <Icon size={18} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Quick Actions</h3>
        <div className="flex gap-3 flex-wrap">
          <Link to="/student/jobs">
            <Button variant="primary" size="sm" id="dashboard-browse-jobs">Browse Jobs</Button>
          </Link>
          <Link to="/student/profile">
            <Button variant="secondary" size="sm" id="dashboard-edit-profile">Edit Profile</Button>
          </Link>
          <Link to="/student/applications">
            <Button variant="secondary" size="sm" id="dashboard-my-applications">My Applications</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
