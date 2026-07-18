// src/pages/public/CompanyLogin.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function CompanyLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const e2 = {};
    if (!form.email) e2.email = 'Email is required';
    if (!form.password) e2.password = 'Password is required';
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setLoading(true);
    const { data, error } = await login('company', form);
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Welcome back!');
    navigate('/company/dashboard');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Link to="/" className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-4">Company Sign In</h1>
          <p className="text-sm text-gray-500 mt-1">Access your company dashboard</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="company-login-email"
              label="Company Email"
              type="email"
              placeholder="hr@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
              required
              autoComplete="email"
            />
            <Input
              id="company-login-password"
              label="Password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
              required
              autoComplete="current-password"
            />
            <Button type="submit" loading={loading} className="w-full" id="company-login-submit">
              Sign In
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          No account?{' '}
          <Link to="/company/register" className="text-blue-600 hover:underline font-medium">
            Register your company
          </Link>
        </p>
        <p className="text-center text-sm text-gray-400 mt-2">
          <Link to="/student/login" className="hover:text-gray-600">
            Student login →
          </Link>
        </p>
      </div>
    </div>
  );
}
