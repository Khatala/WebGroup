// src/pages/student/StudentDashboard.jsx
import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import API from '../../api';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ApplicationsPage from './ApplicationsPage';
import InstitutionsPage from './InstitutionsPage';
import CoursesPage from './CoursesPage';
import InstitutionCoursesPage from './InstitutionCoursesPage';

export default function StudentDashboard() {
  const [user, setUser] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const getActiveTab = () => {
    const path = location.pathname;
    if (path.includes('/applications')) return 'applications';
    if (path.includes('/institutions')) return 'institutions';
    if (path.includes('/courses') && !path.includes('/institutions/')) return 'courses';
    return 'applications'; // default
  };

  const activeTab = getActiveTab();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      {/* Main Content */}
      <div style={{ 
        flex: '1', 
        maxWidth: '1200px', 
        margin: '0 auto', 
        padding: '40px 30px', 
        fontFamily: 'Montserrat, sans-serif', 
        color: '#333', 
        width: '100%',
        paddingTop: '100px' // Account for fixed navbar
      }}>
        {/* Header */}
        <div style={{ 
          borderBottom: '2px solid #000', 
          paddingBottom: '30px', 
          marginBottom: '40px' 
        }}>
          <h1 style={{ 
            margin: '0 0 10px 0', 
            fontSize: '42px', 
            fontWeight: '700',
            fontFamily: 'Playfair Display, serif',
            color: '#000'
          }}>
            Student Dashboard
          </h1>
          <p style={{ 
            margin: '0', 
            fontSize: '18px', 
            color: '#666',
            fontFamily: 'Merriweather, serif'
          }}>
            {user ? `Welcome back, ${user.email}` : 'Browse institutions and courses'}
          </p>
        </div>

        {/* Dashboard Navigation - Only show when not on institution courses page */}
        {!location.pathname.includes('/institutions/') && (
          <div style={{ 
            marginBottom: '40px', 
            borderBottom: '2px solid #e0e0e0',
            paddingBottom: '10px'
          }}>
            <div style={{ display: 'flex', gap: '15px' }}>
              {user && (
                <Link 
                  to="/student/dashboard/applications"
                  style={{ 
                    padding: '16px 32px',
                    backgroundColor: activeTab === 'applications' ? '#000' : 'transparent',
                    color: activeTab === 'applications' ? '#fff' : '#000',
                    border: '2px solid #000',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '16px',
                    fontWeight: '600',
                    display: 'inline-block',
                    transition: 'all 0.3s ease',
                    fontFamily: 'Montserrat, sans-serif'
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'applications') {
                      e.target.style.backgroundColor = '#000';
                      e.target.style.color = '#fff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'applications') {
                      e.target.style.backgroundColor = 'transparent';
                      e.target.style.color = '#000';
                    }
                  }}
                >
                  My Applications
                </Link>
              )}
              <Link 
                to="/student/dashboard/institutions"
                style={{ 
                  padding: '16px 32px',
                  backgroundColor: activeTab === 'institutions' ? '#000' : 'transparent',
                  color: activeTab === 'institutions' ? '#fff' : '#000',
                  border: '2px solid #000',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '16px',
                  fontWeight: '600',
                  display: 'inline-block',
                  transition: 'all 0.3s ease',
                  fontFamily: 'Montserrat, sans-serif'
                }}
                onMouseEnter={(e) => {
                  if (activeTab !== 'institutions') {
                    e.target.style.backgroundColor = '#000';
                    e.target.style.color = '#fff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeTab !== 'institutions') {
                    e.target.style.backgroundColor = 'transparent';
                    e.target.style.color = '#000';
                  }
                }}
              >
                Institutions
              </Link>
              <Link 
                to="/student/dashboard/courses"
                style={{ 
                  padding: '16px 32px',
                  backgroundColor: activeTab === 'courses' ? '#000' : 'transparent',
                  color: activeTab === 'courses' ? '#fff' : '#000',
                  border: '2px solid #000',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  fontSize: '16px',
                  fontWeight: '600',
                  display: 'inline-block',
                  transition: 'all 0.3s ease',
                  fontFamily: 'Montserrat, sans-serif'
                }}
                onMouseEnter={(e) => {
                  if (activeTab !== 'courses') {
                    e.target.style.backgroundColor = '#000';
                    e.target.style.color = '#fff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (activeTab !== 'courses') {
                    e.target.style.backgroundColor = 'transparent';
                    e.target.style.color = '#000';
                  }
                }}
              >
                Courses
              </Link>
            </div>
          </div>
        )}

        {/* Page Content */}
        <div style={{ minHeight: '400px' }}>
          <Routes>
            <Route path="/" element={<ApplicationsPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/institutions" element={<InstitutionsPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/institutions/:institutionId/courses" element={<InstitutionCoursesPage />} />
          </Routes>
        </div>

        {/* Logout - ONLY show when user is logged in and not on institution courses page */}
        {user && !location.pathname.includes('/institutions/') && (
          <div style={{ 
            marginTop: '60px', 
            paddingTop: '30px', 
            borderTop: '2px solid #000' 
          }}>
            <button 
              onClick={logout} 
              style={{ 
                padding: '14px 28px', 
                backgroundColor: 'transparent', 
                color: '#000', 
                border: '2px solid #000', 
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                fontFamily: 'Montserrat, sans-serif',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#000';
                e.target.style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = 'transparent';
                e.target.style.color = '#000';
              }}
            >
              Logout
            </button>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}