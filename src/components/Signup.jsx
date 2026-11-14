
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup } from '../services/api';
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaHeartbeat,
  FaShieldAlt,
  FaCheckCircle
} from 'react-icons/fa';

const Signup = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const username = formData.username.trim();
    const email = formData.email.trim().toLowerCase();

    if (username.length < 3) {
      setError('Username must contain at least 3 characters.');
      return;
    }

    if (formData.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await signup({
        username,
        email,
        password: formData.password
      });

      alert(response.data.message || 'Your account has been created successfully!');
      navigate('/', { replace: true });

    } catch (err) {
      const message = err.response?.data?.message;

      setError(
        message || 'Registration failed. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-11 pr-12 text-gray-800 outline-none transition focus:border-green-500 focus:bg-white focus:ring-4 focus:ring-green-100';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 lg:p-8">

      <div className="w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid lg:grid-cols-2">

        {/* Left Section */}
        <div className="relative hidden min-h-full lg:block">

          <img
            src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1200&q=85"
            alt="Healthcare professionals"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-br from-green-950/90 via-green-900/75 to-green-700/50" />

          <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/15 p-3">
                <FaHeartbeat className="text-2xl" />
              </div>

              <span className="text-2xl font-bold tracking-wide">
                HEALTH MEET
              </span>
            </div>

            <div className="max-w-md">
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-green-300">
                Your health, our priority
              </p>

              <h1 className="text-5xl font-bold leading-tight">
                Better Healthcare Starts With You.
              </h1>

              <p className="mt-6 text-lg leading-8 text-green-50">
                Connect with healthcare professionals, manage appointments,
                and take control of your health journey in one place.
              </p>

              <div className="mt-10 space-y-5">

                <div className="flex items-center gap-3">
                  <FaCheckCircle className="text-green-300" />
                  <span>Find and connect with doctors</span>
                </div>

                <div className="flex items-center gap-3">
                  <FaCheckCircle className="text-green-300" />
                  <span>Manage your medical appointments</span>
                </div>

                <div className="flex items-center gap-3">
                  <FaCheckCircle className="text-green-300" />
                  <span>Access your healthcare dashboard</span>
                </div>

              </div>
            </div>

            <p className="text-sm text-green-100">
              © {new Date().getFullYear()} HEALTH MEET. All rights reserved.
            </p>

          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-14">

          <div className="w-full max-w-md">

            {/* Mobile Logo */}
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="rounded-xl bg-green-600 p-3 text-white">
                <FaHeartbeat className="text-xl" />
              </div>

              <span className="text-xl font-bold text-green-700">
                HEALTH MEET
              </span>
            </div>

            <div className="mb-8">
              <span className="text-sm font-semibold uppercase tracking-widest text-green-600">
                Get started
              </span>

              <h2 className="mt-3 text-3xl font-bold text-gray-900">
                Create your account
              </h2>

              <p className="mt-2 text-gray-500">
                Join HEALTH MEET and manage your healthcare with confidence.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Username */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Username
                </label>

                <div className="relative">
                  <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type="text"
                    name="username"
                    required
                    minLength={3}
                    maxLength={30}
                    autoComplete="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Enter your username"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Email address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a strong password"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-green-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Confirm password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    required
                    autoComplete="new-password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Enter your password again"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-green-600"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* Account Type */}
              <div className="rounded-xl border border-green-100 bg-green-50 p-4">

                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-green-100 p-2 text-green-700">
                    <FaShieldAlt />
                  </div>

                  <div>
                    <p className="font-semibold text-gray-800">
                      Patient Account
                    </p>

                    <p className="text-xs text-gray-500">
                      Standard healthcare access
                    </p>
                  </div>

                  <span className="ml-auto rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Patient
                  </span>
                </div>

              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center rounded-xl bg-green-600 py-4 font-semibold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Creating your account...' : 'Create Account'}
              </button>

            </form>

            <div className="mt-7 text-center">
              <p className="text-sm text-gray-600">
                Already have an account?{' '}
                <Link
                  to="/"
                  className="font-semibold text-green-600 hover:text-green-700"
                >
                  Sign in
                </Link>
              </p>
            </div>

            <div className="mt-8 flex items-start justify-center gap-2 text-center text-xs leading-5 text-gray-400">
              <FaShieldAlt className="mt-0.5 shrink-0" />

              <p>
                Your information is protected. By creating an account, you
                agree to our Terms of Service and Privacy Policy.
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
