// src/pages/company/MyJobs.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Users } from 'lucide-react';
import { companyService } from '../../services/api';
import Table from '../../components/tables/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import { Select } from '../../components/ui/Input';
import { formatDate } from '../../utils/helpers';

const LIMIT = 10;

// Valid forward-only transitions
const TRANSITIONS = {
  draft: ['active'],
  active: ['closed'],
  closed: [],
};

export default function MyJobs() {
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusModal, setStatusModal] = useState(null); // { job, newStatus }
  const [updating, setUpdating] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    const { data, error } = await companyService.getMyJobs({ page, limit: LIMIT });
    setLoading(false);
    if (error) { toast.error(error); return; }
    const d = data.data;
    setJobs(d?.listings || d?.items || []);
    setTotalPages(d?.totalPages ?? (Math.ceil((d?.total || 0) / LIMIT) || 1));
  }, [page]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  async function handleUpdateStatus() {
    if (!statusModal) return;
    setUpdating(true);
    const { error } = await companyService.updateJob(statusModal.job.id, { status: statusModal.newStatus });
    setUpdating(false);
    setStatusModal(null);
    if (error) { toast.error(error); return; }
    toast.success(`Status updated to "${statusModal.newStatus}"`);
    fetchJobs();
  }

  const columns = [
    {
      key: 'title',
      header: 'Title',
      render: (row) => <span className="font-medium text-gray-900">{row.title}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge status={row.status}>{row.status}</Badge>,
    },
    {
      key: 'applicantCount',
      header: 'Applicants',
      render: (row) => (
        <span className="flex items-center gap-1 text-gray-600">
          <Users size={13} />{row.applicantCount || 0} / {row.maxApplicants}
        </span>
      ),
    },
    {
      key: 'applicationDeadline',
      header: 'Deadline',
      render: (row) => formatDate(row.applicationDeadline),
    },
    {
      key: 'actions',
      header: '',
      render: (row) => {
        const nextStatuses = TRANSITIONS[row.status?.toLowerCase()] || [];
        return (
          <div className="flex gap-2">
            {/* View applicants */}
            <Link to={`/company/applicants/${row.id}`}>
              <Button variant="secondary" size="sm" id={`view-applicants-${row.id}`}>
                Applicants
              </Button>
            </Link>
            {/* Advance status */}
            {nextStatuses.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStatusModal({ job: row, newStatus: nextStatuses[0] })}
                id={`update-status-${row.id}`}
              >
                → {nextStatuses[0]}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link to="/company/jobs/create">
          <Button id="my-jobs-create-btn">+ Post New Job</Button>
        </Link>
      </div>

      <Table
        columns={columns}
        data={jobs}
        loading={loading}
        emptyMessage="No job listings yet. Create your first one!"
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Status update confirm modal */}
      <Modal
        isOpen={!!statusModal}
        onClose={() => setStatusModal(null)}
        title="Update Job Status"
        size="sm"
      >
        <p className="text-sm text-gray-600 mb-4">
          Move <strong>{statusModal?.job?.title}</strong> from{' '}
          <Badge status={statusModal?.job?.status}>{statusModal?.job?.status}</Badge>{' '}
          to <Badge status={statusModal?.newStatus}>{statusModal?.newStatus}</Badge>?
          <br />
          <span className="text-xs text-gray-400 mt-1 block">This transition cannot be reversed.</span>
        </p>
        <div className="flex gap-3">
          <Button loading={updating} onClick={handleUpdateStatus} id="confirm-status-update-btn">
            Confirm
          </Button>
          <Button variant="secondary" onClick={() => setStatusModal(null)} id="cancel-status-update-btn">
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
