// src/pages/company/Dashboard.jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { companyService, notificationService } from '../../services/api';
import { Briefcase, Users, Bell, PlusCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';

export default function CompanyDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ activeJobs: 0, totalApplicants: 0, unreadNotifs: 0 });
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const [jobsRes, notifRes] = await Promise.all([
        companyService.getMyJobs({ limit: 5 }),
        notificationService.getNotifications({ read: false, limit: 1 }),
      ]);
      if (jobsRes.data) {
        const items = jobsRes.data.data?.listings || jobsRes.data.data?.items || [];
        setRecentJobs(items);
        const active = items.filter((j) => j.status === 'active').length;
        const applicants = items.reduce((acc, j) => acc + (j.applicantCount || 0), 0);
        setStats((s) => ({ ...s, activeJobs: active, totalApplicants: applicants }));
      }
      if (notifRes.data) {
        setStats((s) => ({ ...s, unreadNotifs: notifRes.data.data?.total ?? 0 }));
      }
      setLoading(false);
    }
    fetchData();
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Spinner size="md" className="text-blue-600" /></div>;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Welcome */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Welcome, {user?.companyName || user?.name || 'Company'} 👋
        </h2>
        <p className="text-sm text-gray-500 mt-1">{user?.email}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active Jobs', value: stats.activeJobs, icon: Briefcase, to: '/company/jobs', color: 'text-blue-600 bg-blue-50' },
          { label: 'Total Applicants', value: stats.totalApplicants, icon: Users, to: '/company/jobs', color: 'text-green-600 bg-green-50' },
          { label: 'Unread Alerts', value: stats.unreadNotifs, icon: Bell, to: '/company/notifications', color: 'text-yellow-600 bg-yellow-50' },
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
          <Link to="/company/jobs/create">
            <Button id="dashboard-post-job"><PlusCircle size={14} /> Post a Job</Button>
          </Link>
          <Link to="/company/jobs">
            <Button variant="secondary" id="dashboard-view-jobs">View My Jobs</Button>
          </Link>
        </div>
      </div>

      {/* Recent jobs */}
      {recentJobs.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Recent Job Listings</h3>
          <div className="space-y-2">
            {recentJobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{job.title}</p>
                  <p className="text-xs text-gray-400 capitalize">{job.status} · {job.applicantCount || 0} applicants</p>
                </div>
                <Link to={`/company/applicants/${job.id}`}>
                  <Button variant="ghost" size="sm" id={`view-applicants-${job.id}`}>View Applicants</Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
