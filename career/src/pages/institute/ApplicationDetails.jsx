// src/pages/institute/ApplicationDetails.jsx
import { useState, useEffect } from 'react';
import API from '../../api';
import { 
  FaArrowLeft, 
  FaUser, 
  FaEnvelope, 
  FaCalendar, 
  FaBook, 
  FaSchool, 
  FaFilePdf, 
  FaFileImage,
  FaDownload,
  FaCheck,
  FaTimes,
  FaClock,
  FaEye,
  FaPhone,
  FaMapMarkerAlt,
  FaGraduationCap,
  FaIdCard,
  FaStar,
  FaFileAlt,
  FaEdit,
  FaTrash,
  FaExclamationTriangle
} from 'react-icons/fa';
import './ApplicationDetails.css';

export default function ApplicationDetails({ applicationId, onBack, onMakeDecision }) {
  const [application, setApplication] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [documents, setDocuments] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(null);

  useEffect(() => {
    if (applicationId) {
      fetchApplicationDetails();
    } else {
      setError('No application ID provided');
      setLoading(false);
    }
  }, [applicationId]);

  const fetchApplicationDetails = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await API.get(`/institutes/applications/${applicationId}`);
      const appData = response.data;
      
      setApplication(appData);
      
      if (appData.documents) {
        try {
          const parsedDocs = typeof appData.documents === 'string' 
            ? JSON.parse(appData.documents) 
            : appData.documents;
          setDocuments(parsedDocs);
        } catch (error) {
          console.error('Error parsing documents:', error);
        }
      }
      
      try {
        const subjectsResponse = await API.get(`/institutes/applications/${applicationId}/subjects`);
        setSubjects(subjectsResponse.data);
      } catch (error) {
        console.error('Error fetching subjects:', error);
        setSubjects([]);
      }
      
    } catch (error) {
      console.error('Error fetching application details:', error);
      setError('Failed to load application details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleMakeAdmissionDecision = async (decision) => {
    if (decisionLoading || !applicationId) return;
    
    const decisionMessages = {
      accepted: 'accept this application and notify the student?',
      waitlisted: 'place this application on the waitlist?',
      rejected: 'reject this application?'
    };
    
    const confirmed = window.confirm(
      `Are you sure you want to ${decisionMessages[decision]}`
    );
    
    if (!confirmed) return;
    
    setDecisionLoading(true);
    try {
      const notes = {
        accepted: 'Congratulations! You have been accepted to our program. Further instructions will follow.',
        waitlisted: 'Your application has been placed on our waitlist. We will contact you if a seat becomes available.',
        rejected: 'Thank you for your application. Unfortunately, we cannot offer you admission at this time. We wish you the best in your future endeavors.'
      }[decision] || '';
      
      await API.post('/institutes/admission-decisions', {
        application_id: applicationId,
        decision: decision,
        decision_notes: notes
      });
      
      if (onMakeDecision) {
        onMakeDecision(applicationId, decision, notes);
      } else {
        fetchApplicationDetails();
      }
      
    } catch (error) {
      console.error('Error making decision:', error);
      alert(error.response?.data?.message || 'Failed to make decision. Please try again.');
    } finally {
      setDecisionLoading(false);
    }
  };

  const downloadDocument = async (documentType) => {
    const doc = documents[documentType];
    if (!doc || !doc.file_url) {
      alert('Document not available for download');
      return;
    }
    
    setDownloadLoading(documentType);
    try {
      const response = await fetch(`http://localhost:5000${doc.file_url}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to download file');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.file_name || `${documentType}_${applicationId}.${doc.file_url.split('.').pop()}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error downloading document:', error);
      alert('Failed to download document. Please try again.');
    } finally {
      setDownloadLoading(null);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'submitted': return '#08111aff';
      case 'under_review': return '#3e3006ff';
      case 'accepted': return '#02400fff';
      case 'rejected': return '#660812ff';
      case 'waitlisted': return '#231d2fff';
      default: return '#6c757d';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'accepted': return <FaCheck />;
      case 'rejected': return <FaTimes />;
      case 'waitlisted': return <FaClock />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="app-detail-screen-container">
        <div className="app-detail-loading">Loading application details...</div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="app-detail-screen-container">
        <div className="app-detail-error-container">
          <h2>{error ? 'Error Loading Application' : 'Application Not Found'}</h2>
          <p>{error || 'The application you\'re looking for doesn\'t exist.'}</p>
          <button onClick={onBack} className="app-detail-back-button">
            <FaArrowLeft /> Back to Applications
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-detail-screen-container">
      <div className="app-detail-screen-header">
        <div>
          <h1>Application Details</h1>
          <p className="app-detail-welcome-message">
            Review application, documents, and make admission decisions
          </p>
        </div>
        <button onClick={onBack} className="app-detail-back-button">
          <FaArrowLeft /> Back to Applications
        </button>
      </div>

      <div className="app-detail-content">
        <div className="app-detail-left-column">
          <div className="app-detail-card">
            <div className="app-detail-card-header">
              <FaBook />
              <h2>Application Overview</h2>
            </div>
            <div className="app-detail-card-body">
              <div className="app-detail-info-item">
                <label>Course Applied For</label>
                <h3>{application.course_name}</h3>
                <p className="app-detail-course-description">
                  {application.course_description || 'No description available'}
                </p>
              </div>
              
              <div className="app-detail-info-grid">
                <div className="app-detail-info-item">
                  <label>Course Fee</label>
                  <p className="app-detail-fee-amount">M{application.fee_amount || '0.00'}</p>
                </div>
                <div className="app-detail-info-item">
                  <label>Application Date</label>
                  <p>
                    <FaCalendar /> {new Date(application.application_date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="app-detail-info-item">
                <label>Application Status</label>
                <div className="app-detail-status-display">
                  <span className="app-detail-status-badge" style={{ backgroundColor: getStatusColor(application.status) }}>
                    {getStatusIcon(application.status)}
                    <span>{application.status.replace('_', ' ').toUpperCase()}</span>
                  </span>
                </div>
              </div>
              
              {application.admission_decision && (
                <div className="app-detail-admission-decision">
                  <label>Admission Decision</label>
                  <div className="app-detail-decision-display">
                    <span className={`app-detail-decision-badge app-detail-decision-${application.admission_decision}`}>
                      {application.admission_decision.toUpperCase()}
                    </span>
                    {application.decision_date && (
                      <span className="app-detail-decision-date">
                        Decided on: {new Date(application.decision_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="app-detail-card">
            <div className="app-detail-card-header">
              <FaUser />
              <h2>Student Information</h2>
            </div>
            <div className="app-detail-card-body">
              <div className="app-detail-student-profile">
                <div className="app-detail-student-avatar">
                  {application.profile_picture ? (
                    <img 
                      src={application.profile_picture} 
                      alt={application.student_name}
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className="app-detail-avatar-fallback">
                    {application.first_name?.charAt(0) || 'S'}
                  </div>
                </div>
                
                <div className="app-detail-student-info">
                  <h3>{application.student_name}</h3>
                  <p className="app-detail-student-email">
                    <FaEnvelope /> {application.student_email}
                  </p>
                </div>
              </div>
              
              <div className="app-detail-info-grid">
                {application.national_id && (
                  <div className="app-detail-info-item">
                    <label><FaIdCard /> National ID</label>
                    <p>{application.national_id}</p>
                  </div>
                )}
                
                {application.date_of_birth && (
                  <div className="app-detail-info-item">
                    <label>Date of Birth</label>
                    <p>{new Date(application.date_of_birth).toLocaleDateString()}</p>
                  </div>
                )}
                
                {application.student_phone && (
                  <div className="app-detail-info-item">
                    <label><FaPhone /> Phone</label>
                    <p>{application.student_phone}</p>
                  </div>
                )}
                
                {application.student_address && (
                  <div className="app-detail-info-item">
                    <label><FaMapMarkerAlt /> Address</label>
                    <p>{application.student_address}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="app-detail-card">
            <div className="app-detail-card-header">
              <FaGraduationCap />
              <h2>Educational Background</h2>
            </div>
            <div className="app-detail-card-body">
              {application.high_school_name ? (
                <>
                  <div className="app-detail-school-info">
                    <div className="app-detail-school-name">
                      <FaSchool />
                      <div>
                        <h4>{application.high_school_name}</h4>
                        {application.graduation_year && (
                          <p className="app-detail-graduation-year">
                            Graduated: {application.graduation_year}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {subjects.length > 0 && (
                    <div className="app-detail-subjects-section">
                      <label>Subjects & Grades</label>
                      <div className="app-detail-subjects-table">
                        <div className="app-detail-table-header">
                          <span>Subject</span>
                          <span>Grade</span>
                        </div>
                        {subjects.map((subject, index) => (
                          <div key={index} className="app-detail-table-row">
                            <span className="app-detail-subject-name">{subject.subject_name}</span>
                            <span className="app-detail-grade-badge">{subject.grade}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="app-detail-no-data">No educational information provided</p>
              )}
            </div>
          </div>
        </div>

        <div className="app-detail-right-column">
          {Object.keys(documents).length > 0 && (
            <div className="app-detail-card">
              <div className="app-detail-card-header">
                <FaFileAlt />
                <h2>Application Documents</h2>
              </div>
              <div className="app-detail-card-body">
                <div className="app-detail-documents-list">
                  {Object.entries(documents).map(([type, doc]) => (
                    <div key={type} className="app-detail-document-item">
                      <div className="app-detail-document-icon">
                        {doc.mimetype?.includes('pdf') ? (
                          <FaFilePdf className="app-detail-pdf-icon" />
                        ) : (
                          <FaFileImage className="app-detail-image-icon" />
                        )}
                      </div>
                      <div className="app-detail-document-info">
                        <h4>{type.replace('_', ' ').toUpperCase()}</h4>
                        <p className="app-detail-file-name">{doc.file_name}</p>
                        <p className="app-detail-file-meta">
                          {(doc.file_size / 1024 / 1024).toFixed(2)} MB • 
                          {doc.uploaded_at && new Date(doc.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button 
                        onClick={() => downloadDocument(type)}
                        disabled={downloadLoading === type}
                        className="app-detail-download-btn"
                      >
                        {downloadLoading === type ? (
                          'Downloading...'
                        ) : (
                          <>
                            <FaDownload /> Download
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {application.status !== 'accepted' && application.status !== 'rejected' && (
            <div className="app-detail-card app-detail-actions-card">
              <div className="app-detail-card-header">
                <FaStar />
                <h2>Admission Decision</h2>
              </div>
              <div className="app-detail-card-body">
                <p className="app-detail-decision-description">
                  Review the application and make an admission decision. The student will be notified of your decision.
                </p>
                
                <div className="app-detail-decision-actions">
                  <button 
                    onClick={() => handleMakeAdmissionDecision('accepted')}
                    disabled={decisionLoading}
                    className="app-detail-decision-btn app-detail-accept-btn"
                  >
                    {decisionLoading ? (
                      'Processing...'
                    ) : (
                      <>
                        <FaCheck /> Accept Application
                      </>
                    )}
                  </button>
                  
                  <button 
                    onClick={() => handleMakeAdmissionDecision('waitlisted')}
                    disabled={decisionLoading}
                    className="app-detail-decision-btn app-detail-waitlist-btn"
                  >
                    {decisionLoading ? (
                      'Processing...'
                    ) : (
                      <>
                        <FaClock /> Waitlist
                      </>
                    )}
                  </button>
                  
                  <button 
                    onClick={() => handleMakeAdmissionDecision('rejected')}
                    disabled={decisionLoading}
                    className="app-detail-decision-btn app-detail-reject-btn"
                  >
                    {decisionLoading ? (
                      'Processing...'
                    ) : (
                      <>
                        <FaTimes /> Reject
                      </>
                    )}
                  </button>
                </div>
                
                {decisionLoading && (
                  <p className="app-detail-decision-note">
                    Processing decision... Please wait.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="app-detail-card app-detail-notes-card">
            <div className="app-detail-card-header">
              <h2>Quick Actions</h2>
            </div>
            <div className="app-detail-card-body">
              <div className="app-detail-quick-actions">
                <button 
                  onClick={onBack}
                  className="app-detail-quick-action-btn"
                >
                  <FaEye /> View All Applications
                </button>
                <button 
                  onClick={() => window.print()}
                  className="app-detail-quick-action-btn"
                >
                  <FaFileAlt /> Print Application
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}