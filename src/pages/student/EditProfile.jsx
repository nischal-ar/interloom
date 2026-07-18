// src/pages/student/EditProfile.jsx
import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { studentService, authService } from '../../services/api';
import Input, { Textarea, Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import SkillsInput from '../../components/forms/SkillsInput';
import Spinner from '../../components/ui/Spinner';

const BRANCHES = ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'IT', 'Chemical', 'Biotech', 'Other'];
const GRAD_YEARS = ['2024', '2025', '2026', '2027', '2028'];

const ALLOWED_DOMAINS = ['.edu', '.ac.in', '.edu.in'];
const BLOCKED_DOMAINS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];

function validateCollegeEmail(email) {
  if (!email) return 'Email is required';
  const lower = email.toLowerCase();
  if (BLOCKED_DOMAINS.some((d) => lower.endsWith('@' + d))) {
    return 'Personal email domains (gmail, yahoo, outlook) are not allowed';
  }
  const valid = ALLOWED_DOMAINS.some((d) => lower.includes(d));
  if (!valid) return 'Please use a valid college email (.edu or .ac.in)';
  return null;
}

const EMPTY_FORM = {
  name: '',
  email: '',
  college: '',
  branch: '',
  graduationYear: '',
  cgpa: '',
  skills: [],
  githubUrl: '',
  linkedinUrl: '',
  bio: '',
  resumeUrl: '',
};

export default function EditProfile() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completeness, setCompleteness] = useState(0);

  // Email Verification States
  const [initialEmail, setInitialEmail] = useState('');
  const [initialVerifiedState, setInitialVerifiedState] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      const { data, error } = await studentService.getProfile();
      setLoading(false);
      if (error) { toast.error(error); return; }
      const p = data.data;
      setCompleteness(p.completenessScore ?? 0);
      setInitialEmail(p.email || '');
      setInitialVerifiedState(p.isEmailVerified || false);
      setIsEmailVerified(p.isEmailVerified || false);
      setForm({
        name: p.name || '',
        email: p.email || '',
        college: p.college || '',
        branch: p.branch || '',
        graduationYear: p.graduationYear?.toString() || '',
        cgpa: p.cgpa?.toString() || '',
        skills: p.skills || [],
        githubUrl: p.githubUrl || '',
        linkedinUrl: p.linkedinUrl || '',
        bio: p.bio || '',
        resumeUrl: p.resumeUrl || '',
      });
    }
    fetchProfile();
  }, []);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    const emailErr = validateCollegeEmail(form.email);
    if (emailErr) e.email = emailErr;
    if (form.cgpa && (isNaN(form.cgpa) || +form.cgpa < 0 || +form.cgpa > 10)) {
      e.cgpa = 'CGPA must be between 0 and 10';
    }
    return e;
  }

  async function handleSendOTP() {
    const emailErr = validateCollegeEmail(form.email);
    if (emailErr) { setErrors({ email: emailErr }); return; }
    setErrors({});
    setSendingOtp(true);
    const { error } = await authService.sendOTP(form.email);
    setSendingOtp(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('OTP sent successfully!');
    }
  }

  async function handleVerifyOTP() {
    if (!otp.trim()) { setErrors({ otp: 'OTP is required' }); return; }
    setErrors({});
    setVerifyingOtp(true);
    const { error } = await authService.verifyOTP(form.email, otp);
    setVerifyingOtp(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Email verified successfully!');
      setIsEmailVerified(true);
      setInitialEmail(form.email);
      setInitialVerifiedState(true);
      setOtp('');
    }
  }

  async function handleSave(evt) {
    evt.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setSaving(true);
    const payload = {
      ...form,
      cgpa: form.cgpa ? parseFloat(form.cgpa) : undefined,
      graduationYear: form.graduationYear ? parseInt(form.graduationYear) : undefined,
    };
    const { data, error } = await studentService.updateProfile(payload);
    setSaving(false);
    if (error) { toast.error(error); return; }
    setCompleteness(data.data?.completenessScore ?? completeness);
    toast.success('Profile saved!');
  }

  if (loading) return <div className="flex justify-center py-16"><Spinner size="md" className="text-blue-600" /></div>;

  return (
    <div className="max-w-2xl">
      {/* Completeness banner */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex items-center gap-4">
        <div className="flex-1">
          <p className="text-xs text-gray-500 mb-1">Profile Completeness</p>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${completeness >= 70 ? 'bg-green-500' : completeness >= 40 ? 'bg-yellow-400' : 'bg-red-400'}`}
              style={{ width: `${completeness}%` }}
            />
          </div>
        </div>
        <span className={`text-sm font-bold ${completeness >= 70 ? 'text-green-600' : completeness >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>
          {completeness}%
        </span>
      </div>

      <form onSubmit={handleSave} noValidate className="space-y-6">
        {/* Email & Verification */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">Email & Verification</h2>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                isEmailVerified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}
            >
              {isEmailVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>

          <div className="flex items-end gap-3">
            <Input
              id="profile-email"
              label="College Email"
              type="email"
              placeholder="you@college.ac.in"
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                if (e.target.value !== initialEmail) {
                  setIsEmailVerified(false);
                } else {
                  setIsEmailVerified(initialVerifiedState);
                }
              }}
              error={errors.email}
              className="flex-1"
              required
            />
            <Button
              variant="secondary"
              onClick={handleSendOTP}
              loading={sendingOtp}
              id="profile-send-otp-btn"
            >
              Send OTP
            </Button>
          </div>

          {!isEmailVerified && (
            <div className="flex items-end gap-3 pt-2">
              <Input
                id="profile-otp"
                label="OTP"
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                error={errors.otp}
                className="flex-1"
                maxLength={6}
              />
              <Button
                onClick={handleVerifyOTP}
                loading={verifyingOtp}
                id="profile-verify-otp-btn"
              >
                Verify OTP
              </Button>
            </div>
          )}
        </div>

        {/* Personal */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Personal Information</h2>
          <Input
            id="profile-name"
            label="Full Name"
            placeholder="Rahul Sharma"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            error={errors.name}
            required
          />
          <Input
            id="profile-college"
            label="College"
            placeholder="IIT Bombay"
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              id="profile-branch"
              label="Branch"
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
            >
              <option value="">Select branch</option>
              {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
            </Select>
            <Select
              id="profile-graduation-year"
              label="Graduation Year"
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
            >
              <option value="">Select year</option>
              {GRAD_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
          <Input
            id="profile-cgpa"
            label="CGPA"
            type="number"
            min="0"
            max="10"
            step="0.01"
            placeholder="8.5"
            value={form.cgpa}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
            error={errors.cgpa}
            helpText="Out of 10"
          />
        </div>

        {/* Skills */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Skills</h2>
          <label className="text-sm font-medium text-gray-700 block">
            Skills <span className="text-xs text-gray-400">(type & press Enter)</span>
          </label>
          <SkillsInput
            id="profile-skills"
            value={form.skills}
            onChange={(skills) => setForm({ ...form, skills })}
            placeholder="e.g. React.js, Python, SQL…"
          />
        </div>

        {/* Links */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 pb-2 border-b border-gray-100">Links & Bio</h2>
          <Input
            id="profile-github"
            label="GitHub URL"
            type="url"
            placeholder="https://github.com/username"
            value={form.githubUrl}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
          />
          <Input
            id="profile-linkedin"
            label="LinkedIn URL"
            type="url"
            placeholder="https://linkedin.com/in/username"
            value={form.linkedinUrl}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
          />
          <Input
            id="profile-resume"
            label="Resume URL"
            type="url"
            placeholder="https://drive.google.com/..."
            value={form.resumeUrl}
            onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
          />
          <Textarea
            id="profile-bio"
            label="Bio"
            placeholder="A short description about yourself…"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            rows={3}
          />
        </div>

        <Button type="submit" loading={saving} id="profile-save-btn">
          Save Profile
        </Button>
      </form>
    </div>
  );
}
