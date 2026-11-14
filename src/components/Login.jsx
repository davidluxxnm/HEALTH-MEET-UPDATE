
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../services/api';
import {
  FaHeartbeat,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaUserMd,
  FaCheckCircle,
  FaEnvelope,
  FaLock
} from 'react-icons/fa';

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberEmail');

    if (rememberedEmail) {
      setFormData(prev => ({ ...prev, email: rememberedEmail }));
      setRememberMe(true);
    }
  }, []);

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
    setLoading(true);

    try {
      const response = await login({
        email: formData.email.trim().toLowerCase(),
        password: formData.password
      });

      const { token, user } = response.data;

      if (!token || !user || !user.role) {
        throw new Error('Invalid login response from server.');
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('userRole', user.role);

      if (rememberMe) {
        localStorage.setItem('rememberEmail', formData.email.trim().toLowerCase());
      } else {
        localStorage.removeItem('rememberEmail');
      }

      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'patient') {
        navigate('/home', { replace: true });
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('userRole');
        setError('Your account has an unsupported role. Please contact support.');
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex">

      {/* LEFT HERO SECTION */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">

        <img
          src="https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1400&q=85"
          alt="Healthcare professionals"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="absolute inset-0 bg-green-950/80" />

        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center">
              <FaHeartbeat className="text-2xl text-green-300" />
            </div>

            <div>
              <h1 className="text-2xl font-bold">HEALTH MEET</h1>
              <p className="text-green-200 text-xs">
                Better Healthcare. Better Connection.
              </p>
            </div>
          </div>

          <div className="max-w-lg">

            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-6">
              <FaShieldAlt className="text-green-300" />
              <span className="text-sm">Secure Healthcare Platform</span>
            </div>

            <h2 className="text-4xl xl:text-5xl font-bold leading-tight mb-6">
              Your health, <span className="text-green-300">our priority.</span>
            </h2>

            <p className="text-green-100 text-lg leading-relaxed mb-8">
              Connect with healthcare professionals, manage appointments
              and take control of your healthcare journey.
            </p>

            <div className="space-y-4">
              {[
                'Connect with professional doctors',
                'Book appointments easily',
                'Secure and confidential healthcare'
              ].map(item => (
                <div key={item} className="flex items-center gap-3">
                  <FaCheckCircle className="text-green-300" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

          </div>

          <div className="text-sm text-green-200">
            © {new Date().getFullYear()} HEALTH MEET. All rights reserved.
          </div>

        </div>
      </div>

      {/* LOGIN SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-10">

        <div className="w-full max-w-md">

          {/* MOBILE LOGO */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-green-600 rounded-xl flex items-center justify-center">
                <FaHeartbeat className="text-white text-xl" />
              </div>

              <h1 className="text-2xl font-bold text-green-700">
                HEALTH MEET
              </h1>
            </div>
          </div>

          {/* LOGIN CARD */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7 sm:p-9">

            <div className="mb-8">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center mb-5">
                <FaUserMd className="text-xl" />
              </div>

              <h2 className="text-3xl font-bold text-gray-900">
                Welcome back
              </h2>

              <p className="text-gray-500 mt-2">
                Sign in to continue to your HEALTH MEET account.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* EMAIL */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-4 py-3.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-gray-50"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    className="w-full pl-11 pr-12 py-3.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-gray-50"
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

              {/* REMEMBER ME */}
              <div className="flex items-center justify-between">

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="w-4 h-4 accent-green-600"
                  />

                  <span className="text-sm text-gray-600">
                    Remember me
                  </span>
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-green-600 hover:text-green-700"
                >
                  Forgot password?
                </Link>

              </div>

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-green-600/20"
              >
                {loading ? (
                  <>
                    <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>

            </form>

            <div className="mt-7 text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link
                  to="/signup"
                  className="font-semibold text-green-600 hover:text-green-700"
                >
                  Create an account
                </Link>
              </p>
            </div>

            <div className="mt-7 pt-6 border-t border-gray-100">
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <FaShieldAlt className="text-green-600" />
                Your information is protected and kept confidential.
              </div>
            </div>

          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            © {new Date().getFullYear()} HEALTH MEET
          </p>

        </div>
      </div>
    </div>
  );
};

export default Login;
