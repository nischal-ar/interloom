// src/pages/public/StudentLogin.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function StudentLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setErrors({});
    setLoading(true);
    const { data, error } = await login('student', form);
    setLoading(false);
    if (error) { toast.error(error); return; }
    toast.success('Welcome back!');
    navigate('/student/dashboard');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Link to="/" className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-4">Student Sign In</h1>
          <p className="text-sm text-gray-500 mt-1">Access your student dashboard</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="student-login-email"
              label="College Email"
              type="email"
              placeholder="you@college.ac.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={errors.email}
              required
              autoComplete="email"
            />
            <Input
              id="student-login-password"
              label="Password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
              required
              autoComplete="current-password"
            />
            <Button type="submit" loading={loading} className="w-full" id="student-login-submit">
              Sign In
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          No account?{' '}
          <Link to="/student/register" className="text-blue-600 hover:underline font-medium">
            Register here
          </Link>
        </p>
        <p className="text-center text-sm text-gray-400 mt-2">
          <Link to="/company/login" className="hover:text-gray-600">
            Company login →
          </Link>
        </p>
      </div>
    </div>
  );
}
