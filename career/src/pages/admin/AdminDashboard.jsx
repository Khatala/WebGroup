// src/pages/admin/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import API from '../../api';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalInstitutes: 0,
    totalStudents: 0,
    totalApplications: 0,
    pendingInstitutes: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentActivities, setRecentActivities] = useState([]);
  const location = useLocation();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchStats(),
        fetchRecentActivities()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await API.get('/admin/stats');
      if (response.data && response.data.stats) {
        setStats(response.data.stats);
      } else {
        const simpleResponse = await API.get('/admin/stats/simple');
        setStats(simpleResponse.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats({
        totalUsers: 0,
        totalInstitutes: 0,
        totalStudents: 0,
        totalApplications: 0,
        pendingInstitutes: 0
      });
    }
  };

  const fetchRecentActivities = async () => {
    try {
      const response = await API.get('/admin/stats');
      if (response.data && response.data.recentActivities) {
        setRecentActivities(response.data.recentActivities);
      }
    } catch (error) {
      console.error('Error fetching recent activities:', error);
      setRecentActivities([]);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <div className="admin-sidebar">
        <div className="sidebar-top">
          <div className="logo-placeholder">A</div>
          <h2>Admin Panel</h2>
          <p>Administration</p>
        </div>
        
<nav className="sidebar-nav">
  <Link 
    to="/admin/dashboard" 
    className={isActive('/admin/dashboard') ? 'active' : ''}
  >
    Dashboard
  </Link>
  
  <div className="nav-group">
    <h4>Management</h4>
    <Link 
      to="/admin/users" 
      className={isActive('/admin/users') ? 'active' : ''}
    >
      Users
    </Link>
    <Link 
      to="/admin/institutes" 
      className={isActive('/admin/institutes') ? 'active' : ''}
    >
      Institutes
    </Link>
    {/* ADD THIS LINK: */}
    <Link 
      to="/admin/applications" 
      className={isActive('/admin/applications') ? 'active' : ''}
    >
      Applications
    </Link>
  </div>

  <div className="nav-group">
    <h4>User</h4>
    <div className="user-info">
      {user?.email}
    </div>
  </div>
</nav>
        
        <div className="sidebar-bottom">
          <button onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main-area">
        <div className="dashboard-main">
          {/* Header */}
          <h1>Admin Dashboard</h1>
          <p>Welcome, {user?.email}</p>
          
          {/* Stats Grid */}
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Users</h3>
              <p>{stats.totalUsers}</p>
            </div>
            
            <div className="stat-card">
              <h3>Total Institutes</h3>
              <p>{stats.totalInstitutes}</p>
            </div>
            
            <div className="stat-card">
              <h3>Total Students</h3>
              <p>{stats.totalStudents}</p>
            </div>
            
            <div className="stat-card">
              <h3>Pending Institutes</h3>
              <p>{stats.pendingInstitutes}</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="quick-actions">
            <Link to="/admin/users" className="action-btn">
              Manage Users
            </Link>
            <Link to="/admin/institutes" className="action-btn">
              Manage Institutes
            </Link>
            <Link to="/admin/applications" className="action-btn">
              View Applications
            </Link>
          </div>

          {/* Recent Activities */}
          <h2>Recent Activities</h2>
          {recentActivities.length > 0 ? (
            <div className="activities-table">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Title</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivities.map((activity, index) => (
                    <tr key={index}>
                      <td>
                        <span className={`activity-badge ${activity.type === 'institute_registration' ? 'badge-institute' : 'badge-application'}`}>
                          {activity.type === 'institute_registration' ? 'Institute' : 'Application'}
                        </span>
                      </td>
                      <td>{activity.title}</td>
                      <td>
                        {new Date(activity.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              No recent activities
            </div>
          )}

        </div>
      </div>
    </div>
  );
}