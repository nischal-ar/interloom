// src/pages/company/Applicants.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ArrowLeft, ExternalLink } from 'lucide-react';

function GithubIcon({ size = 12 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedinIcon({ size = 12 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

import { companyService } from '../../services/api';
import Table from '../../components/tables/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { scoreColor, formatDate } from '../../utils/helpers';

const LIMIT = 10;

const STATUS_OPTIONS = [
  'submitted',
  'under review',
  'shortlisted',
  'rejected',
  'offer extended',
];

function ProfileModal({ student, onClose }) {
  if (!student) return null;
  return (
    <Modal isOpen onClose={onClose} title="Student Profile" size="md">
      <div className="space-y-4 text-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-base">
            {student.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{student.name || '—'}</p>
            <p className="text-xs text-gray-500">{student.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-gray-600">
          <div><p className="text-xs text-gray-400">College</p><p>{student.college || '—'}</p></div>
          <div><p className="text-xs text-gray-400">Branch</p><p>{student.branch || '—'}</p></div>
          <div><p className="text-xs text-gray-400">Graduation Year</p><p>{student.graduationYear || '—'}</p></div>
          <div><p className="text-xs text-gray-400">CGPA</p><p>{student.cgpa ?? '—'}</p></div>
        </div>
        {student.skills?.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-1">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {student.skills.map((s) => (
                <span key={s} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-md">{s}</span>
              ))}
            </div>
          </div>
        )}
        {student.bio && <div><p className="text-xs text-gray-400 mb-1">Bio</p><p className="text-gray-600">{student.bio}</p></div>}
        <div className="flex gap-3 pt-1">
          {student.githubUrl && (
            <a href={student.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
              <GithubIcon size={12} /> GitHub
            </a>
          )}
          {student.linkedinUrl && (
            <a href={student.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
              <LinkedinIcon size={12} /> LinkedIn
            </a>
          )}
          {student.resumeUrl && (
            <a href={student.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
              <ExternalLink size={12} /> Resume
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default function Applicants() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [applicants, setApplicants] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [viewProfile, setViewProfile] = useState(null);
  const [jobTitle, setJobTitle] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  const fetchApplicants = useCallback(async () => {
    setLoading(true);
    const { data, error } = await companyService.getApplicants(jobId, { page, limit: LIMIT });
    setLoading(false);
    if (error) { toast.error(error); return; }
    const d = data.data;
    setApplicants(d?.applicants || d?.items || []);
    setJobTitle(d?.listing?.title || d?.jobTitle || '');
    setTotalPages(d?.totalPages ?? (Math.ceil((d?.total || 0) / LIMIT) || 1));
  }, [jobId, page]);

  useEffect(() => { fetchApplicants(); }, [fetchApplicants]);

  async function handleStatusChange(applicationId, status) {
    setUpdatingId(applicationId);
    const { error } = await companyService.updateApplicationStatus(applicationId, status);
    setUpdatingId(null);
    if (error) { toast.error(error); return; }
    toast.success('Status updated');
    setApplicants((prev) =>
      prev.map((a) => (a.id === applicationId ? { ...a, status } : a))
    );
  }

  async function handleBulkReject() {
    setBulkLoading(true);
    const { error } = await companyService.bulkUpdateStatus(jobId, {
      fromStatus: 'submitted',
      toStatus: 'rejected',
      olderThanDays: 7,
    });
    setBulkLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Bulk rejection applied');
    fetchApplicants();
  }

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <span className="font-medium text-gray-900">
          {row.student?.name || row.studentName || '—'}
        </span>
      ),
    },
    {
      key: 'matchScore',
      header: 'Match Score',
      render: (row) => (
        <span className={`font-bold ${scoreColor(row.matchScore ?? 0)}`}>
          {row.matchScore ?? '—'}%
        </span>
      ),
    },
    {
      key: 'appliedAt',
      header: 'Applied',
      render: (row) => formatDate(row.appliedAt || row.createdAt),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
          disabled={updatingId === row.id}
          className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          id={`status-select-${row.id}`}
          aria-label={`Status for applicant ${row.student?.name || row.id}`}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'profile',
      header: '',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setViewProfile(row.student || row)}
          id={`view-profile-${row.id}`}
        >
          View Profile
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => navigate('/company/jobs')}
          className="text-gray-400 hover:text-gray-700 p-1"
          id="back-to-jobs-btn"
          aria-label="Back to jobs"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h2 className="text-base font-semibold text-gray-900">
            Applicants {jobTitle ? `— ${jobTitle}` : ''}
          </h2>
          <p className="text-xs text-gray-400">Sorted by match score (highest first)</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={bulkLoading}
          onClick={handleBulkReject}
          id="bulk-reject-btn"
        >
          Bulk Reject Submitted &gt;7 Days
        </Button>
      </div>

      <Table
        columns={columns}
        data={applicants}
        loading={loading}
        emptyMessage="No applicants yet for this listing."
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Profile modal */}
      {viewProfile && <ProfileModal student={viewProfile} onClose={() => setViewProfile(null)} />}
    </div>
  );
}
