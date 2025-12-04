import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../../api';
import './AdminApplications.css';

export default function AdminApplications() {
  const [applications, setApplications] = useState([]);
  const [admissionDecisions, setAdmissionDecisions] = useState([]);
  const [selectedTab, setSelectedTab] = useState('applications');
  const [selectedDecisions, setSelectedDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState(null);
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [instituteFilter, setInstituteFilter] = useState('all');
  const [decisionFilter, setDecisionFilter] = useState('all');
  
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchApplications();
    fetchAdmissionDecisions();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      
      try {
        const response = await API.get('/admin/applications/simple');
        setApplications(response.data);
      } catch (firstError) {
        const response = await API.get('/admin/applications');
        const data = response.data?.applications || response.data || [];
        setApplications(data);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError('Failed to load applications. Please try again.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmissionDecisions = async () => {
    try {
      // Get all admission decisions across all institutes
      const response = await API.get('/admin/admission-decisions');
      setAdmissionDecisions(response.data || []);
    } catch (error) {
      console.error('Error fetching admission decisions:', error);
      setAdmissionDecisions([]);
    }
  };

  const publishDecisions = async () => {
    if (selectedDecisions.length === 0) return;
    
    setPublishing(true);
    try {
      await API.post('/admin/admission-decisions/publish', {
        decision_ids: selectedDecisions
      });
      
      setSelectedDecisions([]);
      fetchAdmissionDecisions();
      fetchApplications();
    } catch (error) {
      console.error('Error publishing decisions:', error);
    } finally {
      setPublishing(false);
    }
  };

  const toggleDecisionSelection = (decisionId) => {
    setSelectedDecisions(prev => 
      prev.includes(decisionId) 
        ? prev.filter(id => id !== decisionId)
        : [...prev, decisionId]
    );
  };

  const selectAllUnpublished = () => {
    const unpublishedDecisions = admissionDecisions
      .filter(decision => !decision.is_published)
      .map(decision => decision.id);
    
    setSelectedDecisions(unpublishedDecisions);
  };

  const clearSelection = () => {
    setSelectedDecisions([]);
  };

  const getStatusBadge = (status) => {
    switch(status?.toLowerCase()) {
      case 'submitted':
        return <span className="status-badge status-submitted">Submitted</span>;
      case 'accepted':
        return <span className="status-badge status-accepted">Accepted</span>;
      case 'rejected':
        return <span className="status-badge status-rejected">Rejected</span>;
      case 'waitlisted':
        return <span className="status-badge status-waitlisted">Waitlisted</span>;
      case 'under_review':
        return <span className="status-badge status-under_review">Under Review</span>;
      default:
        return <span className="status-badge status-submitted">{status || 'Submitted'}</span>;
    }
  };

  const getDecisionBadge = (decision, isPublished) => {
    let badgeClass = `decision-badge`;
    
    switch(decision?.toLowerCase()) {
      case 'accepted':
        badgeClass += ' decision-accepted';
        break;
      case 'rejected':
        badgeClass += ' decision-rejected';
        break;
      case 'waitlisted':
        badgeClass += ' decision-waitlisted';
        break;
      default:
        badgeClass += ' decision-pending';
    }
    
    if (isPublished) {
      badgeClass += ' published';
    } else {
      badgeClass += ' draft';
    }
    
    const decisionText = decision?.charAt(0).toUpperCase() + decision?.slice(1) || 'Pending';
    
    return (
      <span className={badgeClass}>
        {decisionText} {isPublished ? '(Published)' : '(Draft)'}
      </span>
    );
  };

  const getUniqueInstitutes = () => {
    const institutes = applications
      .map(app => app.institute_name)
      .filter((name, index, self) => name && self.indexOf(name) === index);
    return institutes.sort();
  };

  const filterDecisions = () => {
    let filtered = [...admissionDecisions];

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(decision =>
        decision.student_name?.toLowerCase().includes(term) ||
        decision.course_name?.toLowerCase().includes(term) ||
        decision.institute_name?.toLowerCase().includes(term) ||
        decision.student_email?.toLowerCase().includes(term)
      );
    }

    // Apply institute filter
    if (instituteFilter !== 'all') {
      filtered = filtered.filter(decision => 
        decision.institute_name?.toLowerCase().includes(instituteFilter.toLowerCase())
      );
    }

    // Apply decision type filter
    if (decisionFilter !== 'all') {
      filtered = filtered.filter(decision => 
        decision.decision?.toLowerCase() === decisionFilter.toLowerCase()
      );
    }

    // Filter only decisions that can be published (accepted, rejected, waitlisted)
    filtered = filtered.filter(decision => 
      ['accepted', 'rejected', 'waitlisted'].includes(decision.decision?.toLowerCase())
    );

    return filtered;
  };

  const filteredDecisions = filterDecisions();
  
  // Get decisions ready for publication (not published yet)
  const readyForPublication = filteredDecisions.filter(d => !d.is_published);
  
  // Get already published decisions
  const publishedDecisions = filteredDecisions.filter(d => d.is_published);

  if (loading) {
    return (
      <div className="admin-applications">
        <div className="admin-sidebar">
          <div className="sidebar-top">
            <div className="logo-placeholder">A</div>
            <h2>Admin Panel</h2>
            <p>Administration</p>
          </div>
          
          <nav className="sidebar-nav">
            <Link to="/admin/dashboard">Dashboard</Link>
            
            <div className="nav-group">
              <h4>Management</h4>
              <Link to="/admin/users">Users</Link>
              <Link to="/admin/institutes">Institutes</Link>
              <Link to="/admin/applications" className="active">Applications</Link>
            </div>

            <div className="nav-group">
              <h4>User</h4>
              <div className="user-info">
                {user?.email || 'Admin'}
              </div>
            </div>
          </nav>
          
          <div className="sidebar-bottom">
            <button onClick={() => {
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              window.location.href = '/login';
            }}>
              Logout
            </button>
          </div>
        </div>

        <div className="admin-main-area">
          <div className="applications-main">
            <div className="loading-screen">
              <div className="spinner"></div>
              <p>Loading applications...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-applications">
      {/* Sidebar */}
      <div className="admin-sidebar">
        <div className="sidebar-top">
          <div className="logo-placeholder">A</div>
          <h2>Admin Panel</h2>
          <p>Administration</p>
        </div>
        
        <nav className="sidebar-nav">
          <Link to="/admin/dashboard">Dashboard</Link>
          
          <div className="nav-group">
            <h4>Management</h4>
            <Link to="/admin/users">Users</Link>
            <Link to="/admin/institutes">Institutes</Link>
            <Link to="/admin/applications" className="active">Applications</Link>
          </div>

          <div className="nav-group">
            <h4>User</h4>
            <div className="user-info">
              {user?.email || 'Admin'}
            </div>
          </div>
        </nav>
        
        <div className="sidebar-bottom">
          <button onClick={() => {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }}>
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="admin-main-area">
        <div className="applications-main">
          {/* Header */}
          <div className="applications-header">
            <div className="header-top">
              <div>
                <h1>Admission Decisions Publishing</h1>
                <p>Publish admission decisions (Accepted, Rejected, Waitlisted) to students</p>
              </div>
              <div className="header-actions">
                <button 
                  onClick={() => {
                    fetchApplications();
                    fetchAdmissionDecisions();
                  }}
                  className="action-btn action-btn-secondary"
                >
                  ↻ Refresh
                </button>
                <Link to="/admin/dashboard" className="action-btn action-btn-primary">
                  ← Dashboard
                </Link>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="tab-navigation">
              <button 
                className={`tab-button ${selectedTab === 'applications' ? 'active' : ''}`}
                onClick={() => setSelectedTab('applications')}
              >
                Applications ({applications.length})
              </button>
              <button 
                className={`tab-button ${selectedTab === 'decisions' ? 'active' : ''}`}
                onClick={() => setSelectedTab('decisions')}
              >
                Admission Decisions ({admissionDecisions.length})
              </button>
            </div>
          </div>

          {selectedTab === 'applications' ? (
            <div className="applications-tab">
              {/* Filter Bar */}
              <div className="filter-bar">
                <div className="filter-group">
                  <label htmlFor="search">Search Applications</label>
                  <input
                    id="search"
                    type="text"
                    placeholder="Search applications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '2px solid #000000',
                      borderRadius: '8px',
                      fontSize: '0.9rem',
                      fontFamily: "'Merriweather', serif",
                      backgroundColor: '#ffffff',
                      color: '#333'
                    }}
                  />
                </div>
                
                <div className="filter-group">
                  <label htmlFor="statusFilter">Application Status</label>
                  <select 
                    id="statusFilter" 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="submitted">Submitted</option>
                    <option value="under_review">Under Review</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                    <option value="waitlisted">Waitlisted</option>
                  </select>
                </div>
                
                <div className="filter-actions">
                  <button 
                    onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                    }}
                    className="action-btn action-btn-secondary"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>

              {/* Applications Table */}
              {error ? (
                <div className="error-state">
                  <h3>Error Loading Applications</h3>
                  <p>{error}</p>
                  <button 
                    onClick={fetchApplications}
                    className="action-btn action-btn-primary"
                  >
                    Try Again
                  </button>
                </div>
              ) : applications.length === 0 ? (
                <div className="empty-state">
                  <h3>No Applications Found</h3>
                  <p>There are no student applications in the system yet.</p>
                </div>
              ) : (
                <div className="applications-table-container">
                  <table className="applications-table">
                    <thead>
                      <tr>
                        <th>Application ID</th>
                        <th>Student</th>
                        <th>Course</th>
                        <th>Institute</th>
                        <th>Status</th>
                        <th>Date Applied</th>
                        <th>Ready to Publish</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map((app) => (
                        <tr key={app.id}>
                          <td>#{app.id}</td>
                          <td>
                            <div className="student-info">
                              <span className="student-name">{app.student_name || 'Unknown Student'}</span>
                              {app.student_email && (
                                <span className="student-email">{app.student_email}</span>
                              )}
                            </div>
                          </td>
                          <td>{app.course_name || 'Unknown Course'}</td>
                          <td>{app.institute_name || 'Unknown Institute'}</td>
                          <td>{getStatusBadge(app.status)}</td>
                          <td>
                            {app.created_at 
                              ? new Date(app.created_at).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })
                              : 'N/A'}
                          </td>
                          <td>
                            {['accepted', 'rejected', 'waitlisted'].includes(app.status?.toLowerCase()) ? (
                              <span className="ready-to-publish">Ready</span>
                            ) : (
                              <span className="not-ready">Not Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="decisions-tab">
              {/* Decisions Header with Bulk Actions */}
              <div className="decisions-header">
                <div className="bulk-actions-panel">
                  <div className="selection-info">
                    <span className="selection-count">
                      {selectedDecisions.length} decisions selected for publishing
                    </span>
                    <span className="unpublished-count">
                      {readyForPublication.length} decisions ready to publish
                    </span>
                  </div>
                  <div className="bulk-action-buttons">
                    <button 
                      onClick={selectAllUnpublished}
                      className="action-btn action-btn-secondary"
                      disabled={readyForPublication.length === 0}
                    >
                      Select All Ready Decisions
                    </button>
                    <button 
                      onClick={clearSelection}
                      className="action-btn action-btn-secondary"
                    >
                      Clear Selection
                    </button>
                    <button 
                      onClick={publishDecisions}
                      className="action-btn action-btn-primary publish-btn"
                      disabled={selectedDecisions.length === 0 || publishing}
                    >
                      {publishing ? 'Publishing...' : `Publish ${selectedDecisions.length} Decision(s)`}
                    </button>
                  </div>
                </div>

                {/* Filter Bar for Decisions */}
                <div className="filter-bar">
                  <div className="filter-group">
                    <label htmlFor="decisionSearch">Search Decisions</label>
                    <input
                      id="decisionSearch"
                      type="text"
                      placeholder="Search decisions..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px',
                        border: '2px solid #000000',
                        borderRadius: '8px',
                        fontSize: '0.9rem',
                        fontFamily: "'Merriweather', serif",
                        backgroundColor: '#ffffff',
                        color: '#333'
                      }}
                    />
                  </div>
                  
                  <div className="filter-group">
                    <label htmlFor="instituteFilter">Institute</label>
                    <select 
                      id="instituteFilter" 
                      value={instituteFilter}
                      onChange={(e) => setInstituteFilter(e.target.value)}
                      className="filter-select"
                    >
                      <option value="all">All Institutes</option>
                      {getUniqueInstitutes().map((institute, index) => (
                        <option key={index} value={institute}>
                          {institute}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="filter-group">
                    <label htmlFor="decisionFilter">Decision Type</label>
                    <select 
                      id="decisionFilter" 
                      value={decisionFilter}
                      onChange={(e) => setDecisionFilter(e.target.value)}
                      className="filter-select"
                    >
                      <option value="all">All Decisions</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                      <option value="waitlisted">Waitlisted</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Ready for Publication Section */}
              {readyForPublication.length > 0 && (
                <div className="section-header">
                  <h3>Ready for Publication ({readyForPublication.length})</h3>
                  <p className="section-description">
                    These decisions have been made by institutes and are ready to be published to students.
                  </p>
                </div>
              )}

              {/* Ready Decisions Grid */}
              {readyForPublication.length === 0 ? (
                <div className="empty-state">
                  <h3>No Decisions Ready for Publication</h3>
                  <p>No decisions match your current filters or all decisions are already published.</p>
                  {(searchTerm || instituteFilter !== 'all' || decisionFilter !== 'all') && (
                    <button 
                      onClick={() => {
                        setSearchTerm('');
                        setInstituteFilter('all');
                        setDecisionFilter('all');
                      }}
                      className="action-btn action-btn-primary"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="decisions-grid">
                  {readyForPublication.map(decision => (
                    <div key={decision.id} className="decision-card draft">
                      <div className="decision-main">
                        <div className="decision-info">
                          <h3>{decision.course_name || 'Unknown Course'}</h3>
                          <div className="decision-meta">
                            <div className="meta-row">
                              <span className="meta-label">Student:</span>
                              <span className="meta-value">{decision.student_name || 'Unknown Student'}</span>
                            </div>
                            <div className="meta-row">
                              <span className="meta-label">Email:</span>
                              <span className="meta-value">{decision.student_email || 'No email'}</span>
                            </div>
                            <div className="meta-row">
                              <span className="meta-label">Institute:</span>
                              <span className="meta-value">{decision.institute_name || 'Unknown Institute'}</span>
                            </div>
                            <div className="meta-row">
                              <span className="meta-label">Decision:</span>
                              <span className="meta-value">
                                {getDecisionBadge(decision.decision, false)}
                              </span>
                            </div>
                            <div className="meta-row">
                              <span className="meta-label">Decision Date:</span>
                              <span className="meta-value">
                                {new Date(decision.created_at).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="decision-status">
                          <span className="publish-status draft">
                            Ready to Publish
                          </span>
                        </div>
                      </div>
                      
                      <div className="decision-actions">
                        <label className="publish-checkbox">
                          <input
                            type="checkbox"
                            checked={selectedDecisions.includes(decision.id)}
                            onChange={() => toggleDecisionSelection(decision.id)}
                          />
                          <span>Select for publication</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Published Decisions Section */}
              {publishedDecisions.length > 0 && (
                <>
                  <div className="section-header published-section">
                    <h3>Already Published ({publishedDecisions.length})</h3>
                    <p className="section-description">
                      These decisions have already been published to students.
                    </p>
                  </div>
                  
                  <div className="decisions-grid published-grid">
                    {publishedDecisions.map(decision => (
                      <div key={decision.id} className="decision-card published">
                        <div className="decision-main">
                          <div className="decision-info">
                            <h3>{decision.course_name || 'Unknown Course'}</h3>
                            <div className="decision-meta">
                              <div className="meta-row">
                                <span className="meta-label">Student:</span>
                                <span className="meta-value">{decision.student_name || 'Unknown Student'}</span>
                              </div>
                              <div className="meta-row">
                                <span className="meta-label">Institute:</span>
                                <span className="meta-value">{decision.institute_name || 'Unknown Institute'}</span>
                              </div>
                              <div className="meta-row">
                                <span className="meta-label">Decision:</span>
                                <span className="meta-value">
                                  {getDecisionBadge(decision.decision, true)}
                                </span>
                              </div>
                              <div className="meta-row">
                                <span className="meta-label">Published Date:</span>
                                <span className="meta-value">
                                  {decision.published_at 
                                    ? new Date(decision.published_at).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'short',
                                        day: 'numeric'
                                      })
                                    : 'Not published'}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="decision-status">
                            <span className="publish-status published">
                              Published
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}