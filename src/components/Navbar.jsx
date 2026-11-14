// src/components/Navbar.js
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHome, faStethoscope, faPhone, faUser, faUserPlus,
  faSignOutAlt, faCalendarCheck, faHeartbeat, faDashboard
} from '@fortawesome/free-solid-svg-icons';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    const userRole = localStorage.getItem('userRole');

    if (token && userData) {
      setLoggedIn(true);
      setRole(userRole);
      try { setUser(JSON.parse(userData)); } catch { setUser(null); }
    } else {
      setLoggedIn(false);
      setUser(null);
      setRole(null);
    }
  }, [location]);

  const goTo = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    localStorage.removeItem('rememberEmail');
    setLoggedIn(false);
    setUser(null);
    setRole(null);
    navigate('/', { replace: true });
    setMobileOpen(false);
  };

  // Hide navbar on login and signup
  if (location.pathname === '/' || location.pathname === '/signup') return null;

  const NavLink = ({ to, icon, label }) => (
    <button
      onClick={() => goTo(to)}
      className={`text-gray-700 hover:text-green-600 flex items-center ${
        location.pathname === to ? 'text-green-600 font-semibold' : ''
      }`}
    >
      <FontAwesomeIcon icon={icon} className="mr-2" />
      {label}
    </button>
  );

  const MobileNavLink = ({ to, icon, label }) => (
    <button
      onClick={() => goTo(to)}
      className="block w-full text-left px-4 py-3 text-gray-700 hover:text-green-600 hover:bg-gray-100 flex items-center border-b border-gray-100"
    >
      <FontAwesomeIcon icon={icon} className="mr-3 w-5" />
      {label}
    </button>
  );

  return (
    <nav className="bg-white shadow-lg fixed top-0 left-0 right-0 z-50">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <div
            className="flex items-center cursor-pointer"
            onClick={() => goTo(role === 'admin' ? '/admin' : '/home')}
          >
            <svg className="h-8 w-8 text-green-600 mr-2" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 8h-1V3H6v5H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zM8 5h8v3H8V5zm8 14H8v-4h8v4zm2-4v2H6v-2H4v-4c0-.55.45-1 1-1h14c.55 0 1 .45 1 1v4h-2z" />
              <circle cx="12" cy="11" r="1" />
            </svg>
            <span className="text-2xl font-bold text-green-600">Health-meet</span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-6">
            {role === 'admin' ? (
              <NavLink to="/admin" icon={faDashboard} label="Admin" />
            ) : (
              <>
                <NavLink to="/home" icon={faHome} label="Home" />
                <NavLink to="/services" icon={faStethoscope} label="Services" />
                <NavLink to="/doctor" icon={faUser} label="Doctor" />
                <NavLink to="/bookappointment" icon={faCalendarCheck} label="Book Appointment" />
                <NavLink to="/contact" icon={faPhone} label="Contact" />
              </>
            )}

            {loggedIn && user && (
              <div className="flex items-center space-x-3 border-l pl-4 border-gray-200">
                <span className="text-sm text-gray-600">
                  <FontAwesomeIcon icon={faHeartbeat} className="mr-1 text-green-600" />
                  {user.username || 'User'}
                  {role === 'admin' && (
                    <span className="ml-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Admin</span>
                  )}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center px-3 py-1.5 text-red-600 hover:text-red-700 border border-red-300 rounded-md hover:bg-red-50 transition text-sm"
                >
                  <FontAwesomeIcon icon={faSignOutAlt} className="mr-1" /> Logout
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-md text-gray-700 hover:text-green-600"
          >
            <svg className={`h-6 w-6 ${mobileOpen ? 'hidden' : 'block'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <svg className={`h-6 w-6 ${mobileOpen ? 'block' : 'hidden'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-gray-50 border-t border-gray-200">
          {role === 'admin' ? (
            <MobileNavLink to="/admin" icon={faDashboard} label="Admin Dashboard" />
          ) : (
            <>
              <MobileNavLink to="/home" icon={faHome} label="Home" />
              <MobileNavLink to="/services" icon={faStethoscope} label="Services" />
              <MobileNavLink to="/doctors" icon={faUser} label="Doctors" />
              <MobileNavLink to="/bookappointment" icon={faCalendarCheck} label="Book Appointment" />
              <MobileNavLink to="/contact" icon={faPhone} label="Contact" />
            </>
          )}

          {loggedIn && user ? (
            <>
              <div className="px-4 py-3 bg-green-50 border-b border-gray-100">
                <p className="text-sm text-gray-600">
                  <FontAwesomeIcon icon={faHeartbeat} className="mr-2 text-green-600" />
                  Logged in as: <span className="font-semibold">{user.username || user.email}</span>
                  {role === 'admin' && (
                    <span className="ml-2 text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">Admin</span>
                  )}
                </p>
              </div>
              <button
                onClick={logout}
                className="block w-full text-left px-4 py-3 text-red-600 hover:text-red-700 hover:bg-red-50 flex items-center"
              >
                <FontAwesomeIcon icon={faSignOutAlt} className="mr-3 w-5" /> Logout
              </button>
            </>
          ) : (
            <>
              <MobileNavLink to="/" icon={faUser} label="Login" />
              <MobileNavLink to="/signup" icon={faUserPlus} label="Sign Up" />
            </>
          )}
        </div>
      )}
    </nav>
  );
}