// src/pages/admin/AdminUsers.jsx
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import API from '../../api';
import './AdminUsers.css';

export default function AdminUsers() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const location = useLocation();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await API.get('/admin/users');
      if (response.data && response.data.users) {
        setUsers(response.data.users);
      } else {
        const simpleResponse = await API.get('/admin/users/simple');
        setUsers(simpleResponse.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (!window.confirm(`Are you sure you want to delete user "${userEmail}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      await API.delete(`/admin/users/${userId}`);
      fetchUsers();
      alert('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Failed to delete user');
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    if (!window.confirm('Are you sure you want to change this user\'s role?')) {
      return;
    }
    
    try {
      await API.put(`/admin/users/${userId}/role`, { role: newRole });
      fetchUsers();
      alert('User role updated successfully');
    } catch (error) {
      console.error('Error changing role:', error);
      alert('Failed to change user role');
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

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (user.first_name && user.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (user.last_name && user.last_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (user.institute_name && user.institute_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="admin-users">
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
        <div className="users-main">
          {/* Header */}
          <div className="users-header">
            <h1>User Management</h1>
          </div>
          
          {/* Filters */}
          <div className="filter-row">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search users by email, name, or institute..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="institute">Institutes</option>
              <option value="admin">Admins</option>
            </select>
          </div>

          {/* Stats Summary */}
          <div className="stats-summary">
            <div className="stat-item">
              <div className="stat-number">{users.length}</div>
              <div className="stat-label">Total Users</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{users.filter(u => u.role === 'student').length}</div>
              <div className="stat-label">Students</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{users.filter(u => u.role === 'institute').length}</div>
              <div className="stat-label">Institutes</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{users.filter(u => u.role === 'admin').length}</div>
              <div className="stat-label">Admins</div>
            </div>
          </div>

          {/* Users Table */}
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Name/Institute</th>
                  <th>Verified</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.id}>
                    <td style={{ fontFamily: 'monospace' }}>{user.id}</td>
                    <td>
                      <div>{user.email}</div>
                      {user.role === 'admin' && (
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 6px',
                          backgroundColor: '#ffebee',
                          color: '#c62828',
                          borderRadius: '3px',
                          fontSize: '11px',
                          marginTop: '4px'
                        }}>
                          ADMIN
                        </span>
                      )}
                    </td>
                    <td>
                      <select
                        value={user.role}
                        onChange={(e) => handleChangeRole(user.id, e.target.value)}
                        className={`role-select role-${user.role}`}
                        disabled={user.role === 'admin'}
                      >
                        <option value="student">Student</option>
                        <option value="institute">Institute</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      {user.role === 'student' && (
                        <div>
                          <div>{user.first_name} {user.last_name}</div>
                          <div style={{ fontSize: '12px', color: '#666' }}>Student</div>
                        </div>
                      )}
                      {user.role === 'institute' && (
                        <div>
                          <div>{user.institute_name || 'Unnamed Institute'}</div>
                          <div style={{ fontSize: '12px', color: '#666' }}>Institute</div>
                        </div>
                      )}
                      {user.role === 'admin' && (
                        <div style={{ fontSize: '12px', color: '#666' }}>System Administrator</div>
                      )}
                    </td>
                    <td>
                      <div 
                        className="verification-status"
                        style={{
                          padding: '6px 12px',
                          borderRadius: '4px',
                          fontSize: '14px',
                          fontWeight: '500',
                          display: 'inline-block',
                          backgroundColor: user.is_verified ? '#e8f5e9' : '#ffebee',
                          color: user.is_verified ? '#2e7d32' : '#c62828'
                        }}
                      >
                        {user.is_verified ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '16px' }}>✓</span> Verified
                          </span>
                        ) : (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ fontSize: '16px' }}>✗</span> Unverified
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          onClick={() => handleDeleteUser(user.id, user.email)}
                          className="btn-delete"
                          disabled={user.role === 'admin'}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="empty-state">
              No users found matching your search criteria
            </div>
          )}

          {/* Pagination Info */}
          {users.length > 0 && (
            <div className="pagination-info">
              Showing {filteredUsers.length} of {users.length} users
              {filterRole !== 'all' && ` (Filtered by: ${filterRole})`}
            </div>
          )}

          {/* Notes */}
          <div className="notes-box">
            <h4>Notes:</h4>
            <ul>
              <li>Admin accounts cannot be deleted through the interface</li>
              <li>Changing a user's role may affect their access to certain features</li>
              <li>Unverified users cannot log in to the system</li>
              <li>Deleting an institute will also delete all its faculties and courses</li>
              <li>Email verification is managed by users via email links</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}