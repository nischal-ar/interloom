import React from 'react';
import { Bell } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/helpers';

const titleMap = {
  '/student/dashboard': 'Dashboard',
  '/student/profile': 'My Profile',
  '/student/jobs': 'Job Listings',
  '/student/applications': 'My Applications',
  '/student/notifications': 'Notifications',
  '/company/dashboard': 'Dashboard',
  '/company/jobs/create': 'Post a Job',
  '/company/jobs': 'My Jobs',
  '/company/notifications': 'Notifications',
};

export default function TopNavbar() {
  const { user, role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const title = titleMap[location.pathname] || 'InternLoom';
  const notifRoute = role === 'company' ? '/company/notifications' : '/student/notifications';
  const displayName = user?.name || user?.companyName || user?.email || '';

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <h1 className="text-base font-semibold text-gray-900">{title}</h1>

      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <button
          onClick={() => navigate(notifRoute)}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
          aria-label="Notifications"
          id="topnav-notifications-btn"
        >
          <Bell size={18} />
        </button>

        {/* Avatar */}
        <div
          className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center cursor-default select-none"
          title={displayName}
          aria-label={`Logged in as ${displayName}`}
        >
          {getInitials(displayName)}
        </div>
      </div>
    </header>
  );
}
