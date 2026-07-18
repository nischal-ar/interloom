// src/pages/public/StudentRegister.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { authService } from '../../services/api';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

// Allowed college email domains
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

export default function StudentRegister() {
  const navigate = useNavigate();

  const [step, setStep] = useState('register'); // register | otp
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    const e2 = {};
    const emailErr = validateCollegeEmail(form.email);
    if (emailErr) e2.email = emailErr;
    if (!form.password || form.password.length < 8) e2.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e2.confirmPassword = 'Passwords do not match';
    if (Object.keys(e2).length) { setErrors(e2); return; }

    setErrors({});
    setLoading(true);
    const { data, error } = await authService.studentRegister({
      email: form.email,
      password: form.password,
    });
    setLoading(false);

    if (error) { toast.error(error); return; }

    toast.success('Account created! Sending OTP…');
    setStep('otp');

    // auto-send OTP
    setOtpLoading(true);
    const { error: otpErr } = await authService.sendOTP(form.email);
    setOtpLoading(false);
    if (otpErr) toast.error('Failed to send OTP: ' + otpErr);
    else toast.success('OTP sent to ' + form.email);
  }

  async function handleSendOTP() {
    setOtpLoading(true);
    const { error } = await authService.sendOTP(form.email);
    setOtpLoading(false);
    if (error) toast.error(error);
    else toast.success('OTP sent!');
  }

  async function handleVerifyOTP(e) {
    e.preventDefault();
    if (!otp.trim()) { setErrors({ otp: 'OTP is required' }); return; }
    setErrors({});
    setLoading(true);
    const { error } = await authService.verifyOTP(form.email, otp);
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Email verified! Please log in.');
    navigate('/student/login');
  }

  if (step === 'otp') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center">
            <Link to="/" className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</Link>
            <h1 className="text-xl font-semibold text-gray-900 mt-4">Verify Your Email</h1>
            <p className="text-sm text-gray-500 mt-1">
              Enter the OTP sent to <strong>{form.email}</strong>
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <form onSubmit={handleVerifyOTP} className="space-y-4" noValidate>
              <Input
                id="student-otp-input"
                label="OTP"
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                error={errors.otp}
                maxLength={6}
                required
                autoComplete="one-time-code"
              />
              <Button type="submit" loading={loading} className="w-full" id="student-verify-otp-btn">
                Verify OTP
              </Button>
            </form>
            <Button
              variant="ghost"
              size="sm"
              className="w-full mt-2"
              loading={otpLoading}
              onClick={handleSendOTP}
              id="student-resend-otp-btn"
            >
              Resend OTP
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Link to="/" className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-4">Create Student Account</h1>
          <p className="text-sm text-gray-500 mt-1">Use your college email to register</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <Input
              id="student-register-email"
              label="College Email"
              type="email"
              placeholder="you@college.ac.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
              helpText="Must be a .edu or .ac.in domain"
              required
              autoComplete="email"
            />
            <Input
              id="student-register-password"
              label="Password"
              type="password"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
              required
              autoComplete="new-password"
            />
            <Input
              id="student-register-confirm-password"
              label="Confirm Password"
              type="password"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              error={errors.confirmPassword}
              required
              autoComplete="new-password"
            />
            <Button type="submit" loading={loading} className="w-full" id="student-register-submit">
              Create Account
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link to="/student/login" className="text-blue-600 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
