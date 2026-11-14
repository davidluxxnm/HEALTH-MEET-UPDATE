
import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Login from './components/Login';
import Signup from './components/Signup';
import Home from './components/Home';
import Services from './components/ServicesContents';
import Doctor from './components/Doctor';
import BookAppointment from './components/BookAppointment';
import Contact from './components/Contact';
import AdminDashboard from './components/AdminDashboard';
import ScrollToTop from './components/ScrollToTop';

// ==================================================
// AUTHENTICATION HELPERS
// ==================================================

const getToken = () => localStorage.getItem('token');

const getUserRole = () =>
  localStorage.getItem('userRole');

// ==================================================
// USER ROUTE
// Only normal users can access these pages
// ==================================================

const UserRoute = ({ children }) => {
  const token = getToken();
  const role = getUserRole();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (role !== 'patient') {
    return <Navigate to="/" replace />;
  }

  return children;
};

// ==================================================
// ADMIN ROUTE
// Only administrators can access dashboard
// ==================================================

const AdminRoute = ({ children }) => {
  const token = getToken();
  const role = getUserRole();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (role === 'patient') {
    return <Navigate to="/home" replace />;
  }

  if (role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
};

// ==================================================
// PUBLIC ROUTE
// Login and Signup
// ==================================================

const PublicRoute = ({ children }) => {
  const token = getToken();
  const role = getUserRole();

  if (token) {
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }

    if (role === 'patient') {
      return <Navigate to="/home" replace />;
    }
  }

  return children;
};

// ==================================================
// LAYOUT
// ==================================================

const Layout = ({ children }) => (
  <>
    <Navbar />
    <main className="pt-16">
      {children}
    </main>
    <Footer />
  </>
);

// ==================================================
// MAIN APP
// ==================================================

function App() {
  return (
    <Router>
      <ScrollToTop />

      <div className="App">

        <Routes>

          {/* PUBLIC ROUTES */}

          <Route
            path="/"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/signup"
            element={
              <PublicRoute>
                <Signup />
              </PublicRoute>
            }
          />

          {/* NORMAL USER ROUTES */}

          <Route
            path="/home"
            element={
              <UserRoute>
                <Layout>
                  <Home />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/services"
            element={
              <UserRoute>
                <Layout>
                  <Services />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/doctor"
            element={
              <UserRoute>
                <Layout>
                  <Doctor />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/doctor/:id"
            element={
              <UserRoute>
                <Layout>
                  <Doctor />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/doctors"
            element={
              <UserRoute>
                <Layout>
                  <Doctor />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/doctors/:id"
            element={
              <UserRoute>
                <Layout>
                  <Doctor />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/bookappointment"
            element={
              <UserRoute>
                <Layout>
                  <BookAppointment />
                </Layout>
              </UserRoute>
            }
          />

          <Route
            path="/contact"
            element={
              <UserRoute>
                <Layout>
                  <Contact />
                </Layout>
              </UserRoute>
            }
          />

          {/* ADMIN ROUTE */}

          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />

          {/* UNKNOWN ROUTES */}

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </div>
    </Router>
  );
}

export default App;
