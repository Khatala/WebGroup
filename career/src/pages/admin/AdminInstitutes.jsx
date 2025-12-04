// src/pages/admin/AdminInstitutes.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import API from '../../api';
import './AdminInstitutes.css';

export default function AdminInstitutes() {
  const [user, setUser] = useState(null);
  const [institutes, setInstitutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // New institute form state
  const [newInstitute, setNewInstitute] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    institute_name: '',
    description: '',
    address: '',
    city: '',
    phone: '',
    website: '',
    institution_type: 'university',
    established_year: '',
    status: 'pending'
  });

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
    fetchInstitutes();
  }, []);

  const fetchInstitutes = async () => {
    try {
      setLoading(true);
      const response = await API.get('/admin/institutes');
      
      // Fix the logo URLs if they exist
      const fixLogoUrls = (institutesData) => {
        if (!Array.isArray(institutesData)) return [];
        
        return institutesData.map(institute => {
          if (!institute) return institute;
          
          return {
            ...institute,
            logo_url: institute.logo_url && !institute.logo_url.startsWith('http')
              ? `http://localhost:5000${institute.logo_url}`
              : institute.logo_url
          };
        });
      };

      // Try different response structures
      let institutesData = [];
      if (response.data && Array.isArray(response.data)) {
        institutesData = response.data;
      } else if (response.data && response.data.institutes && Array.isArray(response.data.institutes)) {
        institutesData = response.data.institutes;
      } else if (response.data && Array.isArray(response.data.data)) {
        institutesData = response.data.data;
      } else {
        // Fallback to simple endpoint
        const simpleResponse = await API.get('/admin/institutes/simple');
        if (simpleResponse.data && Array.isArray(simpleResponse.data)) {
          institutesData = simpleResponse.data;
        }
      }
      
      setInstitutes(fixLogoUrls(institutesData));
    } catch (error) {
      console.error('Error fetching institutes:', error);
      setInstitutes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveInstitute = async (instituteId, instituteName) => {
    if (!window.confirm(`Approve "${instituteName}"?`)) return;
    
    try {
      await API.put(`/admin/institutes/${instituteId}/approve`);
      fetchInstitutes();
      alert('Institute approved');
    } catch (error) {
      console.error('Error approving institute:', error);
      alert('Failed to approve');
    }
  };

  const handleRejectInstitute = async (instituteId, instituteName) => {
    const reason = prompt('Reason for rejection:', 'Does not meet requirements');
    if (reason === null) return;
    
    if (!window.confirm(`Reject "${instituteName}"?`)) return;
    
    try {
      await API.put(`/admin/institutes/${instituteId}/reject`, {
        admin_notes: reason || 'Rejected by admin'
      });
      fetchInstitutes();
      alert('Institute rejected');
    } catch (error) {
      console.error('Error rejecting institute:', error);
      alert('Failed to reject');
    }
  };

  const handleDeleteInstitute = async (instituteId, instituteName) => {
    if (!window.confirm(`Delete "${instituteName}"? This will delete all associated data permanently.`)) return;
    
    try {
      await API.delete(`/admin/institutes/${instituteId}`);
      fetchInstitutes();
      alert('Institute deleted');
    } catch (error) {
      console.error('Error deleting institute:', error);
      alert('Failed to delete');
    }
  };

  const handleViewDetails = (instituteId) => {
    navigate(`/admin/institutes/${instituteId}`);
  };

  const handleCreateInstitute = async () => {
    // Validation
    if (!newInstitute.email || !newInstitute.password || !newInstitute.institute_name) {
      alert('Email, password, and institute name are required');
      return;
    }

    if (newInstitute.password !== newInstitute.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (newInstitute.password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    try {
      setCreateLoading(true);

      // Create the institute user account
      const response = await API.post('/admin/create-institute', {
        email: newInstitute.email,
        password: newInstitute.password,
        institute_name: newInstitute.institute_name,
        description: newInstitute.description,
        address: newInstitute.address,
        city: newInstitute.city,
        phone: newInstitute.phone,
        website: newInstitute.website,
        institution_type: newInstitute.institution_type,
        established_year: newInstitute.established_year,
        status: newInstitute.status,
        is_verified: true // Admin-created institutes are automatically verified
      });

      alert('Institute created successfully!');
      setShowCreateModal(false);
      resetNewInstituteForm();
      fetchInstitutes(); // Refresh the list
    } catch (error) {
      console.error('Error creating institute:', error);
      alert(error.response?.data?.message || 'Failed to create institute');
    } finally {
      setCreateLoading(false);
    }
  };

  const resetNewInstituteForm = () => {
    setNewInstitute({
      email: '',
      password: '',
      confirmPassword: '',
      institute_name: '',
      description: '',
      address: '',
      city: '',
      phone: '',
      website: '',
      institution_type: 'university',
      established_year: '',
      status: 'pending'
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const filteredInstitutes = institutes.filter(institute => {
    if (!institute) return false;
    
    const matchesSearch = institute.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (institute.city && institute.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (institute.email && institute.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (institute.institution_type && institute.institution_type.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = filterStatus === 'all' || institute.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading institutes...</p>
      </div>
    );
  }

  return (
    <div className="admin-institutes">
      {/* Create Institute Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Create New Institute</h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid">
                {/* Account Information */}
                <div className="form-section">
                  <h4>Account Information</h4>
                  <div className="form-group">
                    <label>Email *</label>
                    <input
                      type="email"
                      value={newInstitute.email}
                      onChange={(e) => setNewInstitute({...newInstitute, email: e.target.value})}
                      placeholder="institute@example.com"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Password *</label>
                    <input
                      type="password"
                      value={newInstitute.password}
                      onChange={(e) => setNewInstitute({...newInstitute, password: e.target.value})}
                      placeholder="At least 6 characters"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Confirm Password *</label>
                    <input
                      type="password"
                      value={newInstitute.confirmPassword}
                      onChange={(e) => setNewInstitute({...newInstitute, confirmPassword: e.target.value})}
                      placeholder="Confirm password"
                    />
                  </div>
                </div>

                {/* Institute Information */}
                <div className="form-section">
                  <h4>Institute Information</h4>
                  <div className="form-group">
                    <label>Institute Name *</label>
                    <input
                      type="text"
                      value={newInstitute.institute_name}
                      onChange={(e) => setNewInstitute({...newInstitute, institute_name: e.target.value})}
                      placeholder="Institute Name"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={newInstitute.description}
                      onChange={(e) => setNewInstitute({...newInstitute, description: e.target.value})}
                      placeholder="Brief description of the institute"
                      rows="3"
                    />
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Institution Type</label>
                      <select
                        value={newInstitute.institution_type}
                        onChange={(e) => setNewInstitute({...newInstitute, institution_type: e.target.value})}
                      >
                        <option value="university">University</option>
                        <option value="college">College</option>
                        <option value="polytechnic">Polytechnic</option>
                        <option value="vocational">Vocational</option>
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label>Established Year</label>
                      <input
                        type="number"
                        value={newInstitute.established_year}
                        onChange={(e) => setNewInstitute({...newInstitute, established_year: e.target.value})}
                        placeholder="YYYY"
                        min="1900"
                        max={new Date().getFullYear()}
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="form-section">
                  <h4>Contact Information</h4>
                  <div className="form-group">
                    <label>Address</label>
                    <input
                      type="text"
                      value={newInstitute.address}
                      onChange={(e) => setNewInstitute({...newInstitute, address: e.target.value})}
                      placeholder="Street address"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      value={newInstitute.city}
                      onChange={(e) => setNewInstitute({...newInstitute, city: e.target.value})}
                      placeholder="City"
                    />
                  </div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label>Phone</label>
                      <input
                        type="tel"
                        value={newInstitute.phone}
                        onChange={(e) => setNewInstitute({...newInstitute, phone: e.target.value})}
                        placeholder="Phone number"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Website</label>
                      <input
                        type="url"
                        value={newInstitute.website}
                        onChange={(e) => setNewInstitute({...newInstitute, website: e.target.value})}
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>
                </div>

                {/* Initial Status */}
                <div className="form-section">
                  <h4>Initial Status</h4>
                  <div className="form-group">
                    <label>Status</label>
                    <select
                      value={newInstitute.status}
                      onChange={(e) => setNewInstitute({...newInstitute, status: e.target.value})}
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <small style={{color: '#666', marginTop: '5px', display: 'block'}}>
                      {newInstitute.status === 'approved' 
                        ? 'Approved institutes can immediately start using the system'
                        : newInstitute.status === 'rejected'
                        ? 'Rejected institutes cannot access the system'
                        : 'Pending institutes require admin approval to activate'}
                    </small>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button
                onClick={() => setShowCreateModal(false)}
                className="btn-secondary"
                disabled={createLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateInstitute}
                className="btn-primary"
                disabled={createLoading}
              >
                {createLoading ? 'Creating...' : 'Create Institute'}
              </button>
            </div>
          </div>
        </div>
      )}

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
        <div className="institutes-main">
          {/* Page Header */}
          <div className="page-header">
            <div className="header-row">
              <div>
                <h1>Institute Management</h1>
                <p style={{color: '#666', marginTop: '5px'}}>
                  Manage institutes and their status
                </p>
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <Link to="/admin/dashboard" className="back-button">
                  ← Dashboard
                </Link>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="btn-primary"
                  style={{
                    backgroundColor: '#28a745',
                    border: 'none',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: '500'
                  }}
                >
                  + Add Institute
                </button>
              </div>
            </div>
            
            <div className="filter-row">
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search institutes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="filter-select"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Stats Row */}
          <div className="stats-row">
            <div className="stat-item">
              <div className="stat-number">{institutes.length}</div>
              <div className="stat-label">Total</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{institutes.filter(i => i?.status === 'pending').length}</div>
              <div className="stat-label">Pending</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{institutes.filter(i => i?.status === 'approved').length}</div>
              <div className="stat-label">Approved</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{institutes.filter(i => i?.status === 'rejected').length}</div>
              <div className="stat-label">Rejected</div>
            </div>
          </div>

          {/* Table */}
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInstitutes.map(institute => (
                  <tr key={institute.id}>
                    <td className="mono">{institute.id}</td>
                    <td>
                      <div className="name-cell">
                        <strong>{institute.name}</strong>
                        {institute.description && (
                          <div className="description">
                            {institute.description.length > 100 
                              ? `${institute.description.substring(0, 100)}...` 
                              : institute.description}
                          </div>
                        )}
                        {institute.logo_url && (
                          <img 
                            src={institute.logo_url} 
                            alt="Logo"
                            className="logo-thumb"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="contact-cell">
                        {institute.email && <div>Email: {institute.email}</div>}
                        {institute.phone && <div>Phone: {institute.phone}</div>}
                        {institute.website && (
                          <div>
                            Website: <a href={institute.website} target="_blank" rel="noopener noreferrer">Visit</a>
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="location-cell">
                        {institute.address && <div>{institute.address}</div>}
                        {institute.city && <div>{institute.city}</div>}
                        {institute.established_year && <div>Est: {institute.established_year}</div>}
                      </div>
                    </td>
                    <td>
                      {institute.institution_type && (
                        <span className="type-badge">{institute.institution_type}</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge status-${institute.status}`}>
                        {institute.status === 'approved' ? 'Approved' : 
                         institute.status === 'pending' ? 'Pending Review' : 
                         institute.status === 'rejected' ? 'Rejected' : 'Unknown'}
                      </span>
                      {institute.admin_notes && (
                        <div className="admin-note">Note: {institute.admin_notes}</div>
                      )}
                    </td>
                    <td>
                      {new Date(institute.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="action-cell">
                        <button
                          onClick={() => handleViewDetails(institute.id)}
                          className="btn btn-view"
                        >
                          View Details
                        </button>
                        
                        {institute.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApproveInstitute(institute.id, institute.name)}
                              className="btn btn-approve"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectInstitute(institute.id, institute.name)}
                              className="btn btn-reject"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        
                        {institute.status === 'rejected' && (
                          <button
                            onClick={() => handleApproveInstitute(institute.id, institute.name)}
                            className="btn btn-approve"
                          >
                            Approve
                          </button>
                        )}
                        
                        <button
                          onClick={() => handleDeleteInstitute(institute.id, institute.name)}
                          className="btn btn-delete"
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

          {filteredInstitutes.length === 0 && (
            <div className="no-data">
              {searchTerm || filterStatus !== 'all' ? (
                <>No institutes found matching your criteria. Try adjusting your search or filters.</>
              ) : (
                <>
                  No institutes found. 
                  <button 
                    onClick={() => setShowCreateModal(true)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#007bff',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: '0 5px'
                    }}
                  >
                    Create your first institute
                  </button>
                </>
              )}
            </div>
          )}

          <div className="legend">
            <span>Legend: </span>
            <span className="legend-item pending">Pending</span>
            <span className="legend-item approved">Approved</span>
            <span className="legend-item rejected">Rejected</span>
          </div>

          <div className="notes">
            <h4>Notes:</h4>
            <ul>
              <li>Approved institutes can add courses and receive applications</li>
              <li>Rejected institutes won't be visible to students</li>
              <li>Deleting removes all associated data permanently</li>
              <li>Admins can create new institutes using the "Add Institute" button</li>
              <li>Admin-created institutes are automatically verified</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}