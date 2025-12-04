// src/pages/student/ApplicationsPage.jsx
import { useState, useEffect } from 'react';
import API from '../../api';
import './ApplicationsPage.css';
import { FaCheck, FaTimes, FaClock, FaEye, FaUniversity, FaCalendar, FaMoneyBillWave, FaMapMarkerAlt, FaEnvelope } from 'react-icons/fa';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [admissionDecisions, setAdmissionDecisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchApplications();
    fetchAdmissionDecisions();
  }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await API.get('/students/applications');
      setApplications(response.data);
      setError('');
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmissionDecisions = async () => {
    try {
      const response = await API.get('/students/admission-decisions');
      setAdmissionDecisions(response.data);
    } catch (error) {
      console.error('Error fetching admission decisions:', error);
    }
  };

  const getPublishedAdmissionDecision = (applicationId) => {
    // Only return decisions that are published
    return admissionDecisions.find(decision => 
      decision.application_id === applicationId && 
      decision.is_published === true
    );
  };

  const getDisplayStatus = (app) => {
    const publishedDecision = getPublishedAdmissionDecision(app.id);
    
    // If there's a published decision, show that
    if (publishedDecision) {
      return {
        icon: publishedDecision.decision === 'accepted' ? FaCheck : 
              publishedDecision.decision === 'rejected' ? FaTimes : FaClock,
        text: publishedDecision.decision.charAt(0).toUpperCase() + publishedDecision.decision.slice(1),
        type: 'published_decision',
        decision: publishedDecision,
        color: publishedDecision.decision === 'accepted' ? '#28a745' :
               publishedDecision.decision === 'rejected' ? '#dc3545' : '#ffc107'
      };
    }
    
    // Otherwise, show application status (but only generic status)
    const statusConfigs = {
      submitted: { icon: FaClock, text: 'Submitted', color: '#6c757d' },
      under_review: { icon: FaEye, text: 'Under Review', color: '#17a2b8' },
      // These statuses should only appear if published, but keep as fallback
      accepted: { icon: FaCheck, text: 'Processing', color: '#6c757d' },
      rejected: { icon: FaTimes, text: 'Processing', color: '#6c757d' },
      waitlisted: { icon: FaClock, text: 'Processing', color: '#6c757d' }
    };

    // For accepted/rejected/waitlisted that aren't published yet, show "Processing"
    const displayStatus = ['accepted', 'rejected', 'waitlisted'].includes(app.status) 
      ? 'under_review' 
      : app.status;

    return { 
      ...statusConfigs[displayStatus] || { icon: FaClock, text: 'Pending', color: '#6c757d' }, 
      type: 'application_status' 
    };
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not yet';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="applications-container">
        <h2>Your Applications</h2>
        <div className="loading">Loading your applications...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="applications-container">
        <h2>Your Applications</h2>
        <div className="error">
          <p>{error}</p>
          <button onClick={fetchApplications} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="applications-container">
      <div className="applications-header">
        <h2>Your Applications</h2>
        <button onClick={() => {
          fetchApplications();
          fetchAdmissionDecisions();
        }} className="refresh-button">
          Refresh
        </button>
      </div>

      <div className="status-explanation">
        <div className="explanation-item">
          <FaClock className="icon" style={{ color: '#6c757d' }} />
          <span>Submitted/Under Review - Your application is being processed</span>
        </div>
        <div className="explanation-item">
          <FaCheck className="icon" style={{ color: '#28a745' }} />
          <span>Accepted - Official admission decision published</span>
        </div>
        <div className="explanation-item">
          <FaTimes className="icon" style={{ color: '#dc3545' }} />
          <span>Not Accepted - Official admission decision published</span>
        </div>
        <div className="explanation-item">
          <FaEnvelope className="icon" style={{ color: '#ffc107' }} />
          <span>You will receive an email when decisions are published</span>
        </div>
      </div>
      
      {applications.length === 0 ? (
        <div className="empty-state">
          <p>You haven't applied to any courses yet.</p>
        </div>
      ) : (
        <div className="applications-list">
          {applications.map(app => {
            const statusConfig = getDisplayStatus(app);
            const StatusIcon = statusConfig.icon;
            const publishedDecision = getPublishedAdmissionDecision(app.id);

            return (
              <div key={app.id} className="application-card">
                <div className="application-header">
                  <div className="application-main-info">
                    <h3 className="course-name">{app.course_name}</h3>
                    <div className="institute-info">
                      <FaUniversity className="icon" />
                      <span className="institute-name">{app.institute_name}</span>
                      {app.institute_city && (
                        <>
                          <FaMapMarkerAlt className="icon" />
                          <span className="city">{app.institute_city}</span>
                        </>
                      )}
                    </div>
                    <div className="application-meta">
                      <div className="meta-item">
                        <FaCalendar className="icon" />
                        <span>Applied: {formatDate(app.application_date)}</span>
                      </div>
                      {app.fee_amount && (
                        <div className="meta-item">
                          <FaMoneyBillWave className="icon" />
                          <span>Fee: M{app.fee_amount}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="application-status">
                    <div 
                      className="status-badge" 
                      style={{ 
                        backgroundColor: `${statusConfig.color}15`,
                        borderColor: statusConfig.color,
                        color: statusConfig.color
                      }}
                    >
                      <StatusIcon className="status-icon" />
                      <span className="status-text">{statusConfig.text}</span>
                      {statusConfig.type === 'published_decision' && (
                        <span className="decision-tag">Official Decision</span>
                      )}
                    </div>
                    
                    {statusConfig.type === 'published_decision' && publishedDecision && (
                      <div className="decision-details">
                        <div className="publish-date">
                          <strong>Published:</strong> {formatDate(publishedDecision.published_at)}
                        </div>
                        {publishedDecision.decision_notes && (
                          <div className="decision-notes">
                            <strong>Notes:</strong> {publishedDecision.decision_notes}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {statusConfig.type === 'application_status' && (
                      <div className="processing-notice">
                        <FaClock className="icon" />
                        <span>Decision pending - will be published when ready</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}