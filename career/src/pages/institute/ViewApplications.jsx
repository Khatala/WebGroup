// src/pages/institute/ViewApplications.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import { FaSearch, FaFilter, FaSort, FaCheck, FaTimes, FaClock, FaEye } from 'react-icons/fa';
import './ViewApplications.css';

export default function ViewApplications({ onBack, onViewApplicationDetails }) { // UPDATED: Added onViewApplicationDetails
  const [applications, setApplications] = useState([]);
  const [admissionDecisions, setAdmissionDecisions] = useState([]);
  const [selectedTab, setSelectedTab] = useState('applications');
  const [selectedDecisions, setSelectedDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');

    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }

    fetchApplications();
    fetchAdmissionDecisions();
  }, [navigate]);

  const fetchApplications = async () => {
    try {
      const response = await API.get('/institutes/applications');
      setApplications(response.data);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmissionDecisions = async () => {
    try {
      const response = await API.get('/institutes/admission-decisions');
      setAdmissionDecisions(response.data);
    } catch (error) {
      console.error('Error fetching admission decisions:', error);
    }
  };

  const makeAdmissionDecision = async (applicationId, decision, notes = '') => {
    try {
      await API.post('/institutes/admission-decisions', {
        application_id: applicationId,
        decision: decision,
        decision_notes: notes
      });

      fetchApplications();
      fetchAdmissionDecisions();
    } catch (error) {
      console.error('Error making admission decision:', error);
    }
  };

  const publishDecisions = async () => {
    if (selectedDecisions.length === 0) return;

    setPublishing(true);
    try {
      await API.post('/institutes/admission-decisions/publish', {
        decision_ids: selectedDecisions
      });

      setSelectedDecisions([]);
      fetchAdmissionDecisions();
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

  const selectAllDecisions = () => {
    const unpublishedDecisions = admissionDecisions
      .filter(decision => !decision.is_published)
      .map(decision => decision.id);

    setSelectedDecisions(unpublishedDecisions);
  };

  const clearSelection = () => {
    setSelectedDecisions([]);
  };

  // Filter and sort applications
  const filteredApplications = applications
    .filter(application => {
      const matchesSearch =
        application.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        application.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        application.student_email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.application_date) - new Date(a.application_date);
        case 'oldest':
          return new Date(a.application_date) - new Date(b.application_date);
        case 'name':
          return a.student_name?.localeCompare(b.student_name);
        case 'course':
          return a.course_name?.localeCompare(b.course_name);
        default:
          return 0;
      }
    });

  const getStatusCounts = () => {
    const counts = {
      all: applications.length,
      submitted: applications.filter(app => app.status === 'submitted').length,
      under_review: applications.filter(app => app.status === 'under_review').length,
      accepted: applications.filter(app => app.status === 'accepted').length,
      rejected: applications.filter(app => app.status === 'rejected').length,
      waitlisted: applications.filter(app => app.status === 'waitlisted').length,
    };
    return counts;
  };

  const statusCounts = getStatusCounts();

  if (loading) {
    return (
      <div className="screen-container">
        <div className="loading">Loading applications...</div>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-header">
        <div>
          <h1>Applications & Admissions</h1>
          <p className="welcome-message">
            Manage student applications and admission decisions
          </p>
        </div>
        <button onClick={onBack} className="back-button">
          Back to Dashboard
        </button>
      </div>

      <div className="tab-navigation">
        <button
          className={`tab-button ${selectedTab === 'applications' ? 'active' : ''}`}
          onClick={() => setSelectedTab('applications')}
        >
          Applications ({applications.length})
        </button>
        <button
          className={`tab-button ${selectedTab === 'admissions' ? 'active' : ''}`}
          onClick={() => setSelectedTab('admissions')}
        >
          Admission Decisions ({admissionDecisions.length})
        </button>
      </div>

      {selectedTab === 'applications' ? (
        <div className="applications-tab">
          {/* Search and Filter Bar */}
          <div className="search-filter-bar">
            <div className="search-box">
              <FaSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search students, courses, or emails..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            <div className="filter-controls">
              <div className="filter-group">
                <FaFilter className="filter-icon" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Status ({statusCounts.all})</option>
                  <option value="submitted">Submitted ({statusCounts.submitted})</option>
                  <option value="under_review">Under Review ({statusCounts.under_review})</option>
                  <option value="accepted">Accepted ({statusCounts.accepted})</option>
                  <option value="rejected">Rejected ({statusCounts.rejected})</option>
                  <option value="waitlisted">Waitlisted ({statusCounts.waitlisted})</option>
                </select>
              </div>

              <div className="filter-group">
                <FaSort className="filter-icon" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="filter-select"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="name">Student Name</option>
                  <option value="course">Course Name</option>
                </select>
              </div>
            </div>
          </div>

          {/* Results Summary */}
          <div className="results-summary">
            <p>
              Showing {filteredApplications.length} of {applications.length} applications
              {searchTerm && ` for "${searchTerm}"`}
              {statusFilter !== 'all' && ` with status "${statusFilter}"`}
            </p>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="empty-state">
              <p>No applications found matching your criteria.</p>
              {(searchTerm || statusFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="primary-button"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="applications-grid">
              {filteredApplications.map(application => (
                <div
                  key={application.id}
                  className="application-card"
                  onClick={() => onViewApplicationDetails(application.id)} // UPDATED: Use callback instead of navigate
                  style={{ cursor: 'pointer' }}
                >
                  <div className="application-main">
                    <div className="application-info">
                      <h3 className="course-name">{application.course_name}</h3>
                      <div className="student-info">
                        <span className="student-name">{application.student_name}</span>
                        <span className="student-email">{application.student_email}</span>
                      </div>
                      <div className="application-meta">
                        <span className="application-date">
                          Applied: {new Date(application.application_date).toLocaleDateString()}
                        </span>
                        <span className={`status status-${application.status}`}>
                          {application.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="application-actions">
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent card click
                          makeAdmissionDecision(application.id, 'accepted', 'Congratulations! You have been accepted.');
                        }}
                        className="status-button accept"
                      >
                        <FaCheck /> Accept
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          makeAdmissionDecision(application.id, 'waitlisted', 'Your application has been waitlisted.');
                        }}
                        className="status-button review"
                      >
                        <FaClock /> Waitlist
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          makeAdmissionDecision(application.id, 'rejected', 'Thank you for your application. Unfortunately...');
                        }}
                        className="status-button reject"
                      >
                        <FaTimes /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="admissions-tab">
          <div className="admissions-header">
            <div>
              <h2>Admission Decisions Management</h2>
              <p className="welcome-message">
                Review and publish admission decisions to students
              </p>
            </div>
            <div className="bulk-actions">
              <span className="selection-count">
                {selectedDecisions.length} selected
              </span>
              <button
                onClick={selectAllDecisions}
                className="action-button secondary"
                disabled={admissionDecisions.filter(d => !d.is_published).length === 0}
              >
                Select All Unpublished
              </button>
              <button
                onClick={clearSelection}
                className="action-button secondary"
              >
                Clear Selection
              </button>
              <button
                onClick={publishDecisions}
                className="action-button primary"
                disabled={selectedDecisions.length === 0 || publishing}
              >
                {publishing ? 'Publishing...' : `Publish ${selectedDecisions.length} Decisions`}
              </button>
            </div>
          </div>

          {admissionDecisions.length === 0 ? (
            <div className="empty-state">
              <p>No admission decisions made yet.</p>
              <p className="info-text">Make decisions on applications in the "Applications" tab first.</p>
            </div>
          ) : (
            <div className="decisions-grid">
              {admissionDecisions.map(decision => (
                <div key={decision.id} className={`decision-card ${decision.is_published ? 'published' : 'draft'}`}>
                  <div className="decision-main">
                    <div className="decision-info">
                      <h3>{decision.course_name}</h3>
                      <div className="decision-meta">
                        <p><strong>Student:</strong> {decision.student_name}</p>
                        <p><strong>Email:</strong> {decision.student_email}</p>
                        <p><strong>Decision:</strong>
                          <span className={`decision-badge decision-${decision.decision}`}>
                            {decision.decision}
                          </span>
                        </p>
                        <p><strong>Decision Date:</strong> {new Date(decision.created_at).toLocaleDateString()}</p>
                      </div>

                    </div>

                    <div className="decision-status">
                      <span className={`publish-status ${decision.is_published ? 'published' : 'draft'}`}>
                        {decision.is_published ? 'Published' : 'Draft'}
                      </span>
                      {decision.published_at && (
                        <span className="publish-date">
                          Published: {new Date(decision.published_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {!decision.is_published && (
                    <div className="decision-actions">
                      <label className="publish-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedDecisions.includes(decision.id)}
                          onChange={() => toggleDecisionSelection(decision.id)}
                        />
                        <span>Include in publication</span>
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}