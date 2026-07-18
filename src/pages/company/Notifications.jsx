// src/pages/company/Notifications.jsx
// Reuses the same layout as student notifications — only the data source differs.
import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationService } from '../../services/api';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import { timeAgo } from '../../utils/helpers';

const LIMIT = 15;

export default function CompanyNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifs = useCallback(async () => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (filter === 'unread') params.read = false;
    const { data, error } = await notificationService.getNotifications(params);
    setLoading(false);
    if (error) { toast.error(error); return; }
    const d = data.data;
    setNotifications(d?.notifications || d?.items || []);
    setTotalPages(d?.totalPages ?? (Math.ceil((d?.total || 0) / LIMIT) || 1));
  }, [page, filter]);

  useEffect(() => { fetchNotifs(); }, [fetchNotifs]);

  async function handleMarkRead(id) {
    const { error } = await notificationService.markRead(id);
    if (error) { toast.error(error); return; }
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n));
  }

  async function handleMarkAllRead() {
    setMarkingAll(true);
    const { error } = await notificationService.markAllRead();
    setMarkingAll(false);
    if (error) { toast.error(error); return; }
    toast.success('All marked as read');
    fetchNotifs();
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2">
          {['all', 'unread'].map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setPage(1); }}
              className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors ${
                filter === f ? 'bg-blue-600 text-white' : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
              id={`company-notif-filter-${f}`}
            >
              {f === 'all' ? 'All' : 'Unread'}
            </button>
          ))}
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={markingAll}
          onClick={handleMarkAllRead}
          id="company-mark-all-read-btn"
        >
          <CheckCheck size={14} /> Mark All Read
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="md" className="text-blue-600" /></div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm flex flex-col items-center gap-2">
          <Bell size={32} className="text-gray-200" />
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`bg-white rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                n.isRead ? 'border-gray-200' : 'border-blue-200 bg-blue-50/30'
              }`}
            >
              <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.isRead ? 'bg-gray-300' : 'bg-blue-500'}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${n.isRead ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>
                  {n.message}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <button
                  onClick={() => handleMarkRead(n.id)}
                  className="text-xs text-blue-600 hover:underline flex-shrink-0"
                  id={`company-mark-read-${n.id}`}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
