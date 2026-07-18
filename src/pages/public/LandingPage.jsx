// src/pages/public/LandingPage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, GraduationCap, ArrowRight } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-100 px-8 py-4 flex items-center justify-between">
        <span className="text-blue-600 font-bold text-xl tracking-tight">InternLoom</span>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={() => navigate('/student/login')} id="landing-student-login">
            Student Login
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/company/login')} id="landing-company-login">
            Company Login
          </Button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center py-20">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Campus Hiring Platform for Indian Engineering Colleges
        </div>

        <h1 className="text-4xl font-bold text-gray-900 mb-4 max-w-2xl leading-tight">
          Connect Top Student Talent with the Right Companies
        </h1>

        <p className="text-gray-500 text-base max-w-xl mb-10 leading-relaxed">
          InternLoom intelligently matches pre-screened engineering students with internship and job opportunities — powered by smart skill matching and profile scoring.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          {/* Student CTA */}
          <div className="border border-gray-200 rounded-xl p-6 w-64 text-left hover:border-blue-300 hover:shadow-sm transition-all">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <GraduationCap size={20} className="text-blue-600" />
            </div>
            <h2 className="font-semibold text-gray-900 mb-1">I'm a Student</h2>
            <p className="text-xs text-gray-500 mb-4">Build your profile and discover matched opportunities.</p>
            <div className="flex flex-col gap-2">
              <Button size="sm" onClick={() => navigate('/student/register')} id="landing-student-register">
                Get Started <ArrowRight size={14} />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/student/login')} id="landing-student-login-2">
                Sign In
              </Button>
            </div>
          </div>

          {/* Company CTA */}
          <div className="border border-gray-200 rounded-xl p-6 w-64 text-left hover:border-blue-300 hover:shadow-sm transition-all">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <Briefcase size={20} className="text-green-600" />
            </div>
            <h2 className="font-semibold text-gray-900 mb-1">I'm a Company</h2>
            <p className="text-xs text-gray-500 mb-4">Post roles and find the best-matched student talent.</p>
            <div className="flex flex-col gap-2">
              <Button size="sm" onClick={() => navigate('/company/register')} id="landing-company-register">
                Get Started <ArrowRight size={14} />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/company/login')} id="landing-company-login-2">
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-100 px-8 py-4 text-center text-xs text-gray-400">
        © 2026 InternLoom · InternLoom Hackathon
      </footer>
    </div>
  );
}
