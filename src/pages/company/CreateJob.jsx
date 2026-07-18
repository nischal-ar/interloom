// src/pages/company/CreateJob.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { companyService } from '../../services/api';
import Input, { Textarea, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import SkillsInput from '../../components/forms/SkillsInput';

const EMPTY_FORM = {
  title: '',
  description: '',
  requiredSkills: [],
  preferredSkills: [],
  stipend: '',
  location: 'remote',
  applicationDeadline: '',
  maxApplicants: '',
  status: 'draft',
};

export default function CreateJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.description.trim()) e.description = 'Description is required';
    if (form.requiredSkills.length === 0) e.requiredSkills = 'At least one required skill is needed';
    if (!form.applicationDeadline) e.applicationDeadline = 'Deadline is required';
    if (!form.maxApplicants || +form.maxApplicants < 1) e.maxApplicants = 'Enter a valid max applicants count';
    return e;
  }

  async function handleSubmit(evt) {
    evt.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setLoading(true);
    const payload = {
      ...form,
      stipend: form.stipend ? parseInt(form.stipend) : undefined,
      maxApplicants: parseInt(form.maxApplicants),
    };
    const { data, error } = await companyService.createJob(payload);
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Job listing created!');
    navigate('/company/jobs');
  }

  return (
    <div className="max-w-2xl">
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Basic info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Job Details</h2>
          <Input
            id="job-title"
            label="Job Title"
            placeholder="Frontend Developer Intern"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            error={errors.title}
            required
          />
          <Textarea
            id="job-description"
            label="Description"
            placeholder="Describe the role, responsibilities, and what you're looking for…"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={errors.description}
            rows={5}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              id="job-location"
              label="Location Type"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            >
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="on-site">On-site</option>
            </Select>
            <Input
              id="job-stipend"
              label="Stipend (₹/month)"
              type="number"
              placeholder="15000"
              value={form.stipend}
              onChange={(e) => setForm({ ...form, stipend: e.target.value })}
            />
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Skills</h2>

          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">
              Required Skills <span className="text-red-500">*</span>
            </label>
            <SkillsInput
              id="job-required-skills"
              value={form.requiredSkills}
              onChange={(skills) => setForm({ ...form, requiredSkills: skills })}
              placeholder="e.g. React.js, Node.js…"
            />
            {errors.requiredSkills && <p className="text-xs text-red-500 mt-1">{errors.requiredSkills}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">
              Preferred Skills <span className="text-xs text-gray-400">(optional)</span>
            </label>
            <SkillsInput
              id="job-preferred-skills"
              value={form.preferredSkills}
              onChange={(skills) => setForm({ ...form, preferredSkills: skills })}
              placeholder="e.g. TypeScript, Docker…"
            />
          </div>
        </div>

        {/* Deadline & cap */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Limits & Status</h2>
          <div className="grid grid-cols-2 gap-4">
            <Input
              id="job-deadline"
              label="Application Deadline"
              type="date"
              value={form.applicationDeadline}
              onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              error={errors.applicationDeadline}
              required
            />
            <Input
              id="job-max-applicants"
              label="Max Applicants"
              type="number"
              placeholder="50"
              min="1"
              value={form.maxApplicants}
              onChange={(e) => setForm({ ...form, maxApplicants: e.target.value })}
              error={errors.maxApplicants}
              required
            />
          </div>
          <Select
            id="job-status"
            label="Initial Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            helpText="Draft = not visible to students. Active = visible and accepting applications."
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
          </Select>
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={loading} id="create-job-submit">
            Create Listing
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => navigate('/company/jobs')}
            id="create-job-cancel"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
