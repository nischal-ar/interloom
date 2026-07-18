// src/pages/student/MyApplications.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { jobService } from '../../services/api';
import Table from '../../components/tables/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import { formatDate } from '../../utils/helpers';

const LIMIT = 10;

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [withdrawing, setWithdrawing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    const { data, error } = await jobService.getMyApplications({ page, limit: LIMIT });
    setLoading(false);
    if (error) { toast.error(error); return; }
    const d = data.data;
    setApps(d?.applications || d?.items || []);
    setTotalPages(d?.totalPages ?? (Math.ceil((d?.total || 0) / LIMIT) || 1));
  }, [page]);

  useEffect(() => { fetchApps(); }, [fetchApps]);

  async function handleWithdraw(id) {
    setWithdrawing(id);
    const { error } = await jobService.withdrawApplication(id);
    setWithdrawing(null);
    setConfirmId(null);
    if (error) { toast.error(error); return; }
    toast.success('Application withdrawn');
    fetchApps();
  }

  const columns = [
    {
      key: 'company',
      header: 'Company',
      render: (row) => (
        <span className="font-medium text-gray-900">
          {row.listing?.company?.companyName || row.companyName || '—'}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Role',
      render: (row) => row.listing?.title || row.title || '—',
    },
    {
      key: 'appliedAt',
      header: 'Applied Date',
      render: (row) => formatDate(row.appliedAt || row.createdAt),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (row) =>
        row.status?.toLowerCase() === 'submitted' ? (
          <Button
            variant="danger"
            size="sm"
            loading={withdrawing === row.id}
            onClick={() => setConfirmId(row.id)}
            id={`withdraw-btn-${row.id}`}
          >
            Withdraw
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <Table
        columns={columns}
        data={apps}
        loading={loading}
        emptyMessage="No applications yet. Start browsing jobs!"
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Confirm withdraw modal */}
      <Modal
        isOpen={!!confirmId}
        onClose={() => setConfirmId(null)}
        title="Withdraw Application"
        size="sm"
      >
        <p className="text-sm text-gray-600 mb-4">
          Are you sure you want to withdraw this application? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <Button
            variant="danger"
            loading={withdrawing === confirmId}
            onClick={() => handleWithdraw(confirmId)}
            id="confirm-withdraw-btn"
          >
            Withdraw
          </Button>
          <Button variant="secondary" onClick={() => setConfirmId(null)} id="cancel-withdraw-btn">
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
