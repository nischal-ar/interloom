import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  User,
  Briefcase,
  FileText,
  Bell,
  PlusCircle,
  LogOut,
} from 'lucide-react';

const studentLinks = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/profile', label: 'My Profile', icon: User },
  { to: '/student/jobs', label: 'Job Listings', icon: Briefcase },
  { to: '/student/applications', label: 'My Applications', icon: FileText },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
];

const companyLinks = [
  { to: '/company/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/company/jobs/create', label: 'Post a Job', icon: PlusCircle },
  { to: '/company/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/company/notifications', label: 'Notifications', icon: Bell },
];

export default function Sidebar() {
  const { role, user, logout } = useAuth();
  const navigate = useNavigate();
  const links = role === 'company' ? companyLinks : studentLinks;

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <aside className="w-56 min-h-screen bg-white border-r border-gray-200 flex flex-col">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-gray-100">
        <span className="text-blue-600 font-bold text-lg tracking-tight">InternLoom</span>
        <p className="text-xs text-gray-400 mt-0.5 capitalize">{role} Portal</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5" aria-label="Sidebar navigation">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-gray-100">
        <div className="flex items-center gap-2 px-3 py-2 mb-1">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
            {user?.name?.[0]?.toUpperCase() || user?.companyName?.[0]?.toUpperCase() || '?'}
          </div>
          <p className="text-xs text-gray-600 truncate font-medium">
            {user?.name || user?.companyName || user?.email}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="nav-link w-full text-red-500 hover:bg-red-50 hover:text-red-600"
          id="sidebar-logout-btn"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </aside>
  );
}
