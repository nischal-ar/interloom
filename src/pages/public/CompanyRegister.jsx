// src/pages/public/CompanyRegister.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { authService } from '../../services/api';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function CompanyRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ companyName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.companyName.trim()) e.companyName = 'Company name is required';
    if (!form.email) e.email = 'Email is required';
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  }

  async function handleSubmit(evt) {
    evt.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setLoading(true);
    const { error } = await authService.companyRegister({
      companyName: form.companyName,
      email: form.email,
      password: form.password,
    });
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Company registered! Please login.');
    navigate('/company/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Link to="/" className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-4">Register Your Company</h1>
          <p className="text-sm text-gray-500 mt-1">Start hiring top student talent</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="company-register-name"
              label="Company Name"
              type="text"
              placeholder="Acme Corp"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              error={errors.companyName}
              required
            />
            <Input
              id="company-register-email"
              label="Corporate Email"
              type="email"
              placeholder="hr@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
              required
              autoComplete="email"
            />
            <Input
              id="company-register-password"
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
              id="company-register-confirm-password"
              label="Confirm Password"
              type="password"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              error={errors.confirmPassword}
              required
              autoComplete="new-password"
            />
            <Button type="submit" loading={loading} className="w-full" id="company-register-submit">
              Register Company
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already registered?{' '}
          <Link to="/company/login" className="text-blue-600 hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
