import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, User, Mail, Lock, Phone, BookOpen, Hash, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    collegeRegistrationNumber: '',
    phone: '',
    department: 'Computer Science & Engineering',
    college: 'SRKR Engineering College',
  });
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const departments = [
    'Computer Science & Engineering',
    'Information Technology',
    'Electronics & Communication Engineering',
    'Electrical & Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Artificial Intelligence & Data Science',
    'Computer Science & Business Systems',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Frontend validation for all 6 mandatory fields
    if (!formData.name.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (!formData.email.trim()) {
      setFormError('Email Address is required.');
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }
    if (!formData.collegeRegistrationNumber.trim()) {
      setFormError('College Registration Number is required (e.g. 22B91A0501).');
      return;
    }
    if (!formData.phone.trim()) {
      setFormError('Contact Phone Number is required.');
      return;
    }
    if (!formData.department.trim()) {
      setFormError('Branch / Department is required.');
      return;
    }

    setLoading(true);
    // Public signup strictly creates Student accounts only
    const result = await register({
      ...formData,
      collegeRegistrationNumber: formData.collegeRegistrationNumber.trim().toUpperCase(),
      studentIdNumber: formData.collegeRegistrationNumber.trim().toUpperCase(),
      role: 'student',
    });
    setLoading(false);

    if (result.success) {
      navigate('/student/my-events', { replace: true });
    } else {
      setFormError(result.message || 'Registration failed. Please check your inputs.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-xl w-full space-y-6 bg-navy-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-indigo to-brand-violet flex items-center justify-center text-white mx-auto shadow-glow">
            <GraduationCap className="w-7 h-7 text-indigo-200" />
          </div>
          <div className="inline-block px-3 py-1 rounded-full bg-brand-indigo/10 border border-brand-indigo/20 text-brand-indigo text-xs font-semibold tracking-wide">
            SRKR Engineering College • Student Portal
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Create Student Account</h2>
          <p className="text-xs text-slate-400">
            Sign up to discover hackathons, technical symposiums, workshops, and sports championships.
          </p>
        </div>

        {formError && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        {/* Form with 6 Mandatory Fields */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Field 1: Full Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-brand-indigo" />
              <span>Full Name</span>
              <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Sai Varun Singamsetti"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo transition-colors"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Field 2: Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-brand-indigo" />
                <span>College / Personal Email</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="student@srkr.ac.in"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo transition-colors"
                required
              />
            </div>

            {/* Field 3: Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-indigo" />
                <span>Password</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="At least 6 characters"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo transition-colors"
                minLength={6}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Field 4: College Registration Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-brand-indigo" />
                <span>College Reg. Number</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={formData.collegeRegistrationNumber}
                onChange={(e) => setFormData({ ...formData, collegeRegistrationNumber: e.target.value })}
                placeholder="e.g. 22B91A0501"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 uppercase focus:outline-none focus:border-brand-indigo transition-colors"
                required
              />
            </div>

            {/* Field 5: Phone Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-brand-indigo" />
                <span>Phone Number</span>
                <span className="text-rose-400">*</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g. 9848012345"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-indigo transition-colors"
                required
              />
            </div>
          </div>

          {/* Field 6: Branch / Department */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-brand-indigo" />
              <span>Branch / Department</span>
              <span className="text-rose-400">*</span>
            </label>
            <select
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-indigo transition-colors"
              required
            >
              {departments.map((dept) => (
                <option key={dept} value={dept} className="bg-slate-900 text-white">
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl gradient-button text-white text-xs font-bold flex items-center justify-center gap-2 shadow-glow disabled:opacity-50 transition-all hover:opacity-95"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Complete Student Registration</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center text-xs text-slate-400 border-t border-slate-800/80 pt-4">
          <span>Already registered with SRKR Hub? </span>
          <Link to="/login" className="font-bold text-brand-indigo hover:underline">
            Log In here
          </Link>
        </div>
      </div>
    </div>
  );
};
