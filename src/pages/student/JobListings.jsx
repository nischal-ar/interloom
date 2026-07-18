// src/pages/student/JobListings.jsx
import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { MapPin, DollarSign, Zap, Star, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { jobService } from '../../services/api';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import Modal from '../../components/ui/Modal';
import { formatDate, scoreColor, truncate } from '../../utils/helpers';

const LIMIT = 10;

function JobCard({ job, onApply, applying }) {
  const [expanded, setExpanded] = useState(false);
  const score = job.matchScore ?? 0;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-200 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h3 className="font-semibold text-gray-900 text-base">{job.title}</h3>
            <Badge status={job.status} />
          </div>
          <p className="text-sm text-gray-500">{job.company?.companyName || job.companyName}</p>
        </div>

        {/* Match score */}
        <div className="flex-shrink-0 text-right">
          <div className={`text-2xl font-bold ${scoreColor(score)}`}>{score}%</div>
          <div className="text-xs text-gray-400">match</div>
        </div>
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-4 mt-3 text-xs text-gray-500 flex-wrap">
        <span className="flex items-center gap-1"><MapPin size={12} />{job.location}</span>
        {job.stipend && <span className="flex items-center gap-1"><DollarSign size={12} />₹{job.stipend}/mo</span>}
        {job.applicationDeadline && (
          <span className="flex items-center gap-1">
            <Calendar size={12} />Deadline: {formatDate(job.applicationDeadline)}
          </span>
        )}
      </div>

      {/* Required skills */}
      {job.requiredSkills?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.requiredSkills.map((s) => (
            <span key={s} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-md flex items-center gap-1">
              <Zap size={10} />{s}
            </span>
          ))}
        </div>
      )}

      {/* Preferred skills */}
      {job.preferredSkills?.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {job.preferredSkills.map((s) => (
            <span key={s} className="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-md flex items-center gap-1">
              <Star size={10} />{s}
            </span>
          ))}
        </div>
      )}

      {/* Description (collapsible) */}
      {expanded && (
        <p className="mt-3 text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-3">
          {job.description}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100">
        <Button
          size="sm"
          onClick={() => onApply(job)}
          loading={applying === job.id}
          disabled={job.alreadyApplied || job.status === 'closed'}
          id={`apply-btn-${job.id}`}
        >
          {job.alreadyApplied ? 'Applied ✓' : 'Apply Now'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
          id={`details-btn-${job.id}`}
        >
          {expanded ? <><ChevronUp size={14} /> Hide</> : <><ChevronDown size={14} /> Details</>}
        </Button>
      </div>
    </div>
  );
}

export default function JobListings() {
  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [confirmJob, setConfirmJob] = useState(null);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    const params = { page, limit: LIMIT };
    if (search) params.search = search;
    if (locationFilter) params.location = locationFilter;
    const { data, error } = await jobService.getListings(params);
    setLoading(false);
    if (error) { toast.error(error); return; }
    const d = data.data;
    setJobs(d?.listings || d?.items || []);
    setTotalPages(d?.totalPages ?? (Math.ceil((d?.total || 0) / LIMIT) || 1));
  }, [page, search, locationFilter]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  async function handleApply(job) {
    setApplying(job.id);
    const { error } = await jobService.applyToJob(job.id);
    setApplying(null);
    if (error) { toast.error(error); return; }
    toast.success(`Applied to ${job.title}!`);
    setConfirmJob(null);
    // Refresh to update alreadyApplied state
    fetchJobs();
  }

  return (
    <div className="max-w-3xl space-y-4">
      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          id="job-search-input"
          type="text"
          placeholder="Search jobs…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          id="job-location-filter"
          value={locationFilter}
          onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Locations</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="on-site">On-site</option>
        </select>
      </div>

      {/* Results count */}
      {!loading && (
        <p className="text-xs text-gray-400">
          Showing page {page} of {totalPages} — listings ranked by your match score
        </p>
      )}

      {/* Job cards */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="md" className="text-blue-600" /></div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">No listings found.</div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onApply={(j) => setConfirmJob(j)}
              applying={applying}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Apply confirm modal */}
      <Modal
        isOpen={!!confirmJob}
        onClose={() => setConfirmJob(null)}
        title="Confirm Application"
        size="sm"
      >
        <p className="text-sm text-gray-600 mb-4">
          Apply to <strong>{confirmJob?.title}</strong> at{' '}
          <strong>{confirmJob?.company?.companyName || confirmJob?.companyName}</strong>?
        </p>
        <div className="flex gap-3">
          <Button
            onClick={() => handleApply(confirmJob)}
            loading={applying === confirmJob?.id}
            id="confirm-apply-btn"
          >
            Confirm Apply
          </Button>
          <Button variant="secondary" onClick={() => setConfirmJob(null)} id="cancel-apply-btn">
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
