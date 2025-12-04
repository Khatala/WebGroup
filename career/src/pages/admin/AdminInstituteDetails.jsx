import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer 
} from 'recharts';
import API from '../../api';
import './AdminInstituteDetails.css';

// Modal Component
const Modal = ({ show, onClose, title, children, footer }) => {
  if (!show) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.stopPropagation();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="modal-header">
          <h3>{title}</h3>
          <button onClick={onClose} className="modal-close">×</button>
        </div>
        <div className="modal-body">
          {children}
        </div>
        {footer && (
          <div className="modal-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

// Feedback Message Modal Component
const MessageModal = ({ show, onClose, type = 'info', title, message, onConfirm, confirmText = 'OK', showCancel = false }) => {
  if (!show) return null;

  const getIcon = () => {
    switch(type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return 'ℹ️';
    }
  };

  const getColor = () => {
    switch(type) {
      case 'success': return '#28a745';
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#007bff';
      default: return '#007bff';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content message-modal" 
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-header" style={{ borderBottomColor: getColor() }}>
          <h3 style={{ color: getColor() }}>
            <span style={{ marginRight: '10px' }}>{getIcon()}</span>
            {title}
          </h3>
          <button onClick={onClose} className="modal-close">×</button>
        </div>
        <div className="modal-body" style={{ padding: '25px' }}>
          <p style={{ margin: 0, fontSize: '16px', lineHeight: '1.6' }}>{message}</p>
        </div>
        <div className="modal-footer" style={{ padding: '20px 25px', borderTop: '1px solid #e0e0e0' }}>
          <div style={{ display: 'flex', gap: '10px', justifyContent: showCancel ? 'space-between' : 'flex-end' }}>
            {showCancel && (
              <button
                onClick={onClose}
                className="btn-secondary"
                style={{ padding: '10px 25px' }}
              >
                Cancel
              </button>
            )}
            <button
              onClick={onConfirm || onClose}
              className="btn-primary"
              style={{ 
                padding: '10px 30px',
                backgroundColor: getColor(),
                borderColor: getColor()
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Confirmation Modal Component
const ConfirmationModal = ({ 
  show, 
  onClose, 
  title, 
  message, 
  onConfirm, 
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning',
  isLoading = false
}) => {
  if (!show) return null;

  const getColor = () => {
    switch(type) {
      case 'danger': return '#dc3545';
      case 'warning': return '#ffc107';
      case 'info': return '#007bff';
      default: return '#ffc107';
    }
  };

  const getIcon = () => {
    switch(type) {
      case 'danger': return '⚠️';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return '⚠️';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content confirmation-modal" 
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-header" style={{ borderBottomColor: getColor() }}>
          <h3 style={{ color: getColor() }}>
            <span style={{ marginRight: '10px' }}>{getIcon()}</span>
            {title}
          </h3>
          <button onClick={onClose} className="modal-close" disabled={isLoading}>×</button>
        </div>
        <div className="modal-body" style={{ padding: '25px' }}>
          <p style={{ margin: 0, fontSize: '16px', lineHeight: '1.6', whiteSpace: 'pre-line' }}>{message}</p>
        </div>
        <div className="modal-footer" style={{ padding: '20px 25px', borderTop: '1px solid #e0e0e0' }}>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              onClick={onClose}
              className="btn-secondary"
              style={{ padding: '10px 25px' }}
              disabled={isLoading}
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className="btn-primary"
              style={{ 
                padding: '10px 30px',
                backgroundColor: getColor(),
                borderColor: getColor()
              }}
              disabled={isLoading}
            >
              {isLoading ? 'Processing...' : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Rejection Reason Modal
const RejectionModal = ({ show, onClose, onConfirm, isLoading = false }) => {
  const [reason, setReason] = useState('Does not meet requirements');

  const handleSubmit = () => {
    if (reason.trim()) {
      onConfirm(reason.trim());
    }
  };

  if (!show) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '500px' }}
      >
        <div className="modal-header" style={{ borderBottomColor: '#dc3545' }}>
          <h3 style={{ color: '#dc3545' }}>⚠️ Reject Institute</h3>
          <button onClick={onClose} className="modal-close" disabled={isLoading}>×</button>
        </div>
        <div className="modal-body" style={{ padding: '25px' }}>
          <div className="form-group">
            <label>Reason for Rejection</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for rejection"
              rows="4"
              style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}
            />
            <small style={{ color: '#666', display: 'block', marginTop: '5px' }}>
              This reason will be sent to the institute and recorded in admin notes.
            </small>
          </div>
        </div>
        <div className="modal-footer" style={{ padding: '20px 25px', borderTop: '1px solid #e0e0e0' }}>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              onClick={onClose}
              className="btn-secondary"
              style={{ padding: '10px 25px' }}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="btn-primary"
              style={{ 
                padding: '10px 30px',
                backgroundColor: '#dc3545',
                borderColor: '#dc3545'
              }}
              disabled={isLoading || !reason.trim()}
            >
              {isLoading ? 'Processing...' : 'Reject Institute'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AdminInstituteDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [instituteData, setInstituteData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [actionLoading, setActionLoading] = useState(false);
  
  // Message Modals
  const [messageModal, setMessageModal] = useState({
    show: false,
    type: 'info',
    title: '',
    message: '',
    onConfirm: null
  });

  // Confirmation Modals
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    type: 'warning',
    title: '',
    message: '',
    onConfirm: null,
    isLoading: false
  });

  // Rejection Modal
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  
  // Faculty Modal States
  const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
  const [showEditFacultyModal, setShowEditFacultyModal] = useState(false);
  const [facultyForm, setFacultyForm] = useState({
    name: '',
    description: ''
  });
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [facultyActionLoading, setFacultyActionLoading] = useState(false);
  
  // Course Modal States
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [showEditCourseModal, setShowEditCourseModal] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [courseForm, setCourseForm] = useState({
    faculty_id: '',
    name: '',
    description: '',
    fee_amount: '',
    seats_available: '',
    featured_image: null,
    imagePreview: ''
  });
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseActionLoading, setCourseActionLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Show message modal helper
  const showMessage = useCallback((type, title, message, onConfirm = null) => {
    setMessageModal({
      show: true,
      type,
      title,
      message,
      onConfirm: onConfirm || (() => setMessageModal(prev => ({ ...prev, show: false })))
    });
  }, []);

  // Show confirmation modal helper
  const showConfirmation = useCallback((title, message, onConfirm, type = 'warning') => {
    setConfirmModal({
      show: true,
      type,
      title,
      message,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isLoading: true }));
        await onConfirm();
        setConfirmModal(prev => ({ ...prev, show: false, isLoading: false }));
      },
      isLoading: false
    });
  }, []);

  // Show validation error
  const showValidationError = useCallback((message) => {
    showMessage('error', 'Validation Error', message);
  }, [showMessage]);

  // Show success message
  const showSuccess = useCallback((message, onConfirm = null) => {
    showMessage('success', 'Success', message, onConfirm);
  }, [showMessage]);

  // Show error message
  const showError = useCallback((message) => {
    showMessage('error', 'Error', message);
  }, [showMessage]);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setUser(userData);
    fetchInstituteDetails();
  }, [id]);

  const fetchInstituteDetails = async () => {
    try {
      setLoading(true);
      const response = await API.get(`/admin/institutes/${id}/detailed`);
      
      const fixLogoUrl = (data) => {
        if (!data || !data.institute) return data;
        
        return {
          ...data,
          institute: {
            ...data.institute,
            logo_url: data.institute.logo_url && 
                     !data.institute.logo_url.startsWith('http')
              ? `http://localhost:5000${data.institute.logo_url}`
              : data.institute.logo_url
          }
        };
      };
      
      setInstituteData(fixLogoUrl(response.data));
    } catch (error) {
      console.error('Error fetching institute details:', error);
      showError('Failed to load institute details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Faculty Modal Functions with useCallback
  const handleOpenAddFaculty = useCallback(() => {
    setFacultyForm({
      name: '',
      description: ''
    });
    setShowAddFacultyModal(true);
  }, []);

  const handleOpenEditFaculty = useCallback((faculty) => {
    setEditingFaculty(faculty);
    setFacultyForm({
      name: faculty.name,
      description: faculty.description || ''
    });
    setShowEditFacultyModal(true);
  }, []);

  const handleFacultyFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setFacultyForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  const handleAddFaculty = async () => {
    if (!facultyForm.name.trim()) {
      showValidationError('Faculty name is required');
      return;
    }

    try {
      setFacultyActionLoading(true);
      await API.post(`/admin/institutes/${id}/faculties`, facultyForm);
      showSuccess('Faculty added successfully');
      setShowAddFacultyModal(false);
      await fetchInstituteDetails();
    } catch (error) {
      console.error('Error adding faculty:', error);
      showError(error.response?.data?.message || 'Failed to add faculty. Please try again.');
    } finally {
      setFacultyActionLoading(false);
    }
  };

  const handleEditFaculty = async () => {
    if (!facultyForm.name.trim()) {
      showValidationError('Faculty name is required');
      return;
    }

    try {
      setFacultyActionLoading(true);
      await API.put(`/admin/faculties/${editingFaculty.id}`, facultyForm);
      showSuccess('Faculty updated successfully');
      setShowEditFacultyModal(false);
      await fetchInstituteDetails();
    } catch (error) {
      console.error('Error editing faculty:', error);
      showError(error.response?.data?.message || 'Failed to update faculty. Please try again.');
    } finally {
      setFacultyActionLoading(false);
    }
  };

  const handleDeleteFaculty = async (facultyId, facultyName) => {
    showConfirmation(
      'Delete Faculty',
      `Are you sure you want to delete "${facultyName}" and all its courses? This action cannot be undone.`,
      async () => {
        try {
          await API.delete(`/admin/faculties/${facultyId}`);
          showSuccess('Faculty deleted successfully');
          await fetchInstituteDetails();
        } catch (error) {
          console.error('Error deleting faculty:', error);
          showError(error.response?.data?.message || 'Failed to delete faculty. Please try again.');
        }
      },
      'danger'
    );
  };

  // Course Modal Functions with useCallback
  const handleOpenAddCourse = useCallback((faculty) => {
    setSelectedFaculty(faculty);
    setCourseForm({
      faculty_id: faculty.id,
      name: '',
      description: '',
      fee_amount: '',
      seats_available: '',
      featured_image: null,
      imagePreview: ''
    });
    setShowAddCourseModal(true);
  }, []);

  const handleOpenEditCourse = useCallback((course) => {
    setEditingCourse(course);
    const faculty = instituteData?.faculties?.find(f => 
      instituteData?.courses?.some(c => c.id === course.id && c.faculty_id === f.id)
    );
    setSelectedFaculty(faculty);
    setCourseForm({
      faculty_id: course.faculty_id,
      name: course.name,
      description: course.description || '',
      fee_amount: course.fee_amount || '',
      seats_available: course.seats_available || '',
      featured_image: null,
      imagePreview: course.featured_image || ''
    });
    setShowEditCourseModal(true);
  }, [instituteData]);

  const handleCourseFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setCourseForm(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  const handleAddCourse = async () => {
    if (!courseForm.name.trim()) {
      showValidationError('Course name is required');
      return;
    }

    if (!courseForm.faculty_id) {
      showValidationError('Faculty is required');
      return;
    }

    try {
      setCourseActionLoading(true);
      const formData = new FormData();
      formData.append('faculty_id', courseForm.faculty_id);
      formData.append('name', courseForm.name);
      formData.append('description', courseForm.description);
      formData.append('fee_amount', courseForm.fee_amount);
      formData.append('seats_available', courseForm.seats_available);
      
      if (courseForm.featured_image) {
        formData.append('featured_image', courseForm.featured_image);
      }

      await API.post(`/admin/institutes/courses`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      showSuccess('Course added successfully');
      setShowAddCourseModal(false);
      await fetchInstituteDetails();
    } catch (error) {
      console.error('Error adding course:', error);
      showError(error.response?.data?.message || 'Failed to add course. Please try again.');
    } finally {
      setCourseActionLoading(false);
    }
  };

  const handleEditCourse = async () => {
    if (!courseForm.name.trim()) {
      showValidationError('Course name is required');
      return;
    }

    try {
      setCourseActionLoading(true);
      const formData = new FormData();
      formData.append('name', courseForm.name);
      formData.append('description', courseForm.description);
      formData.append('fee_amount', courseForm.fee_amount);
      formData.append('seats_available', courseForm.seats_available);
      
      if (courseForm.featured_image) {
        formData.append('featured_image', courseForm.featured_image);
      }

      await API.put(`/admin/courses/${editingCourse.id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      showSuccess('Course updated successfully');
      setShowEditCourseModal(false);
      await fetchInstituteDetails();
    } catch (error) {
      console.error('Error editing course:', error);
      showError(error.response?.data?.message || 'Failed to update course. Please try again.');
    } finally {
      setCourseActionLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId, courseName) => {
    showConfirmation(
      'Delete Course',
      `Are you sure you want to delete "${courseName}"? This action cannot be undone.`,
      async () => {
        try {
          await API.delete(`/admin/courses/${courseId}`);
          showSuccess('Course deleted successfully');
          await fetchInstituteDetails();
        } catch (error) {
          console.error('Error deleting course:', error);
          showError(error.response?.data?.message || 'Failed to delete course. Please try again.');
        }
      },
      'danger'
    );
  };

  const handleImageChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showError('File size too large. Maximum size is 5MB.');
        return;
      }
      setCourseForm(prev => ({
        ...prev,
        featured_image: file,
        imagePreview: URL.createObjectURL(file)
      }));
    }
  }, [showError]);

  const handleApprove = async () => {
    showConfirmation(
      'Approve Institute',
      `Are you sure you want to approve "${instituteData.institute.name}"?`,
      async () => {
        try {
          setActionLoading(true);
          await API.put(`/admin/institutes/${id}/approve`);
          await fetchInstituteDetails();
          showSuccess('Institute approved successfully');
        } catch (error) {
          console.error('Error approving institute:', error);
          showError('Failed to approve institute. Please try again.');
        } finally {
          setActionLoading(false);
        }
      },
      'info'
    );
  };

  const handleReject = () => {
    setShowRejectionModal(true);
  };

  const handleRejectConfirm = async (reason) => {
    showConfirmation(
      'Reject Institute',
      `Are you sure you want to reject "${instituteData.institute.name}"?`,
      async () => {
        try {
          setActionLoading(true);
          await API.put(`/admin/institutes/${id}/reject`, {
            admin_notes: reason || 'Rejected by admin'
          });
          await fetchInstituteDetails();
          showSuccess('Institute rejected successfully');
          setShowRejectionModal(false);
        } catch (error) {
          console.error('Error rejecting institute:', error);
          showError('Failed to reject institute. Please try again.');
        } finally {
          setActionLoading(false);
        }
      },
      'danger'
    );
  };

  const handleDelete = async () => {
    showConfirmation(
      'Delete Institute',
      `Are you absolutely sure you want to delete "${instituteData.institute.name}"? This will permanently delete:\n\n• The institute record\n• All faculties (${instituteData?.faculties?.length || 0})\n• All courses (${instituteData?.courses?.length || 0})\n• All applications (${instituteData?.stats?.total_applications || 0})\n• All admission decisions\n• The user account\n\nThis action cannot be undone!`,
      async () => {
        try {
          setActionLoading(true);
          await API.delete(`/admin/institutes/${id}`);
          showSuccess('Institute deleted successfully', () => {
            navigate('/admin/institutes');
          });
        } catch (error) {
          console.error('Error deleting institute:', error);
          showError('Failed to delete institute. Please try again.');
        } finally {
          setActionLoading(false);
        }
      },
      'danger'
    );
  };

  const handleUpdateStatus = async (newStatus) => {
    showConfirmation(
      'Update Status',
      `Are you sure you want to change the status to "${newStatus}"?`,
      async () => {
        try {
          setActionLoading(true);
          await API.put(`/admin/institutes/${id}/status`, {
            status: newStatus,
            admin_notes: `Status changed to ${newStatus} by admin`
          });
          await fetchInstituteDetails();
          showSuccess(`Institute status updated to ${newStatus}`);
        } catch (error) {
          console.error('Error updating status:', error);
          showError('Failed to update status. Please try again.');
        } finally {
          setActionLoading(false);
        }
      },
      'info'
    );
  };

  const logout = useCallback(() => {
    showConfirmation(
      'Logout',
      'Are you sure you want to logout?',
      () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      },
      'warning'
    );
  }, [showConfirmation]);

  const isActive = useCallback((path) => {
    return location.pathname === path;
  }, [location.pathname]);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  const formatDateTime = useCallback((dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  const prepareChartData = useCallback(() => {
    if (!instituteData) return { 
      applicationData: [], 
      admissionData: [], 
      facultyData: [],
      applicationPieData: [],
      admissionPieData: []
    };

    const { stats, admissionStats, faculties } = instituteData;

    const applicationPieData = [
      { name: 'Pending', value: stats?.pending_applications || 0, color: '#FFC107' },
      { name: 'Accepted', value: stats?.accepted_applications || 0, color: '#28A745' },
      { name: 'Rejected', value: stats?.rejected_applications || 0, color: '#DC3545' }
    ].filter(item => item.value > 0);

    const admissionPieData = [
      { name: 'Accepted', value: admissionStats?.accepted_decisions || 0, color: '#28A745' },
      { name: 'Rejected', value: admissionStats?.rejected_decisions || 0, color: '#DC3545' },
      { name: 'Published', value: admissionStats?.published_decisions || 0, color: '#007BFF' }
    ].filter(item => item.value > 0);

    const applicationData = [
      { name: 'Pending', count: stats?.pending_applications || 0 },
      { name: 'Accepted', count: stats?.accepted_applications || 0 },
      { name: 'Rejected', count: stats?.rejected_applications || 0 }
    ];

    const admissionData = [
      { name: 'Accepted', count: admissionStats?.accepted_decisions || 0 },
      { name: 'Rejected', count: admissionStats?.rejected_decisions || 0 },
      { name: 'Published', count: admissionStats?.published_decisions || 0 }
    ];

    const facultyData = faculties.map(faculty => ({
      name: faculty.name.length > 15 ? faculty.name.substring(0, 15) + '...' : faculty.name,
      courses: faculty.course_count || 0
    }));

    return { 
      applicationData, 
      admissionData, 
      facultyData,
      applicationPieData,
      admissionPieData
    };
  }, [instituteData]);

  // Memoized modals
  const addFacultyModal = useMemo(() => (
    <Modal
      show={showAddFacultyModal}
      onClose={() => setShowAddFacultyModal(false)}
      title="Add New Faculty"
      footer={
        <>
          <button
            onClick={() => setShowAddFacultyModal(false)}
            className="btn-secondary"
            disabled={facultyActionLoading}
          >
            Cancel
          </button>
          <button
            onClick={handleAddFaculty}
            className="btn-primary"
            disabled={facultyActionLoading}
          >
            {facultyActionLoading ? 'Adding...' : 'Add Faculty'}
          </button>
        </>
      }
    >
      <div className="form-section">
        <div className="form-group">
          <label>Faculty Name *</label>
          <input
            type="text"
            name="name"
            value={facultyForm.name}
            onChange={handleFacultyFormChange}
            placeholder="e.g., Faculty of Science"
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={facultyForm.description}
            onChange={handleFacultyFormChange}
            placeholder="Brief description of the faculty"
            rows="4"
          />
        </div>
      </div>
    </Modal>
  ), [showAddFacultyModal, facultyForm, facultyActionLoading, handleFacultyFormChange]);

  const editFacultyModal = useMemo(() => (
    <Modal
      show={showEditFacultyModal}
      onClose={() => setShowEditFacultyModal(false)}
      title={`Edit Faculty - ${editingFaculty?.name || ''}`}
      footer={
        <>
          <button
            onClick={() => setShowEditFacultyModal(false)}
            className="btn-secondary"
            disabled={facultyActionLoading}
          >
            Cancel
          </button>
          <button
            onClick={handleEditFaculty}
            className="btn-primary"
            disabled={facultyActionLoading}
          >
            {facultyActionLoading ? 'Updating...' : 'Update Faculty'}
          </button>
        </>
      }
    >
      <div className="form-section">
        <div className="form-group">
          <label>Faculty Name *</label>
          <input
            type="text"
            name="name"
            value={facultyForm.name}
            onChange={handleFacultyFormChange}
            placeholder="e.g., Faculty of Science"
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={facultyForm.description}
            onChange={handleFacultyFormChange}
            placeholder="Brief description of the faculty"
            rows="4"
          />
        </div>
      </div>
    </Modal>
  ), [showEditFacultyModal, editingFaculty, facultyForm, facultyActionLoading, handleFacultyFormChange]);

  const addCourseModal = useMemo(() => (
    <Modal
      show={showAddCourseModal}
      onClose={() => setShowAddCourseModal(false)}
      title={`Add Course - ${selectedFaculty?.name || ''}`}
      footer={
        <>
          <button
            onClick={() => setShowAddCourseModal(false)}
            className="btn-secondary"
            disabled={courseActionLoading || uploadingImage}
          >
            Cancel
          </button>
          <button
            onClick={handleAddCourse}
            className="btn-primary"
            disabled={courseActionLoading || uploadingImage}
          >
            {courseActionLoading ? 'Adding...' : 'Add Course'}
          </button>
        </>
      }
    >
      <div className="form-section">
        <div className="form-group">
          <label>Course Name *</label>
          <input
            type="text"
            name="name"
            value={courseForm.name}
            onChange={handleCourseFormChange}
            placeholder="e.g., Computer Science"
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={courseForm.description}
            onChange={handleCourseFormChange}
            placeholder="Course description"
            rows="4"
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Fee Amount</label>
            <input
              type="number"
              name="fee_amount"
              value={courseForm.fee_amount}
              onChange={handleCourseFormChange}
              placeholder="e.g., 15000"
            />
          </div>
          <div className="form-group">
            <label>Available Seats</label>
            <input
              type="number"
              name="seats_available"
              value={courseForm.seats_available}
              onChange={handleCourseFormChange}
              placeholder="e.g., 50"
            />
          </div>
        </div>
        <div className="form-group">
          <label>Course Image</label>
          <div className="image-upload-container">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              id="course-image-upload"
              style={{ display: 'none' }}
            />
            <label htmlFor="course-image-upload" className="image-upload-button">
              Choose Image
            </label>
            {courseForm.imagePreview && (
              <div className="image-preview">
                <img src={courseForm.imagePreview} alt="Preview" />
                <button
                  type="button"
                  onClick={() => setCourseForm(prev => ({...prev, featured_image: null, imagePreview: ''}))}
                  className="remove-image"
                >
                  Remove
                </button>
              </div>
            )}
            <small style={{color: '#666', display: 'block', marginTop: '5px'}}>
              Recommended size: 800x450px. Max file size: 5MB
            </small>
          </div>
        </div>
      </div>
    </Modal>
  ), [showAddCourseModal, selectedFaculty, courseForm, courseActionLoading, uploadingImage, handleCourseFormChange, handleImageChange]);

  const editCourseModal = useMemo(() => (
    <Modal
      show={showEditCourseModal}
      onClose={() => setShowEditCourseModal(false)}
      title={`Edit Course - ${editingCourse?.name || ''}`}
      footer={
        <>
          <button
            onClick={() => setShowEditCourseModal(false)}
            className="btn-secondary"
            disabled={courseActionLoading || uploadingImage}
          >
            Cancel
          </button>
          <button
            onClick={handleEditCourse}
            className="btn-primary"
            disabled={courseActionLoading || uploadingImage}
          >
            {courseActionLoading ? 'Updating...' : 'Update Course'}
          </button>
        </>
      }
    >
      <div className="form-section">
        <div className="form-group">
          <label>Course Name *</label>
          <input
            type="text"
            name="name"
            value={courseForm.name}
            onChange={handleCourseFormChange}
            placeholder="e.g., Computer Science"
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={courseForm.description}
            onChange={handleCourseFormChange}
            placeholder="Course description"
            rows="4"
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Fee Amount</label>
            <input
              type="number"
              name="fee_amount"
              value={courseForm.fee_amount}
              onChange={handleCourseFormChange}
              placeholder="e.g., 15000"
            />
          </div>
          <div className="form-group">
            <label>Available Seats</label>
            <input
              type="number"
              name="seats_available"
              value={courseForm.seats_available}
              onChange={handleCourseFormChange}
              placeholder="e.g., 50"
            />
          </div>
        </div>
        <div className="form-group">
          <label>Course Image</label>
          <div className="image-upload-container">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              id="edit-course-image-upload"
              style={{ display: 'none' }}
            />
            <label htmlFor="edit-course-image-upload" className="image-upload-button">
              {courseForm.imagePreview ? 'Change Image' : 'Choose Image'}
            </label>
            {courseForm.imagePreview && (
              <div className="image-preview">
                <img src={courseForm.imagePreview} alt="Preview" />
                <button
                  type="button"
                  onClick={() => setCourseForm(prev => ({...prev, featured_image: null, imagePreview: ''}))}
                  className="remove-image"
                >
                  Remove
                </button>
              </div>
            )}
            <small style={{color: '#666', display: 'block', marginTop: '5px'}}>
              Recommended size: 800x450px. Max file size: 5MB
            </small>
          </div>
        </div>
      </div>
    </Modal>
  ), [showEditCourseModal, editingCourse, courseForm, courseActionLoading, uploadingImage, handleCourseFormChange, handleImageChange]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading institute details...</p>
      </div>
    );
  }

  if (!instituteData) {
    return (
      <div className="loading-screen">
        <div>Institute not found</div>
        <Link to="/admin/institutes" style={{ marginTop: '20px', display: 'inline-block' }}>
          Back to Institutes
        </Link>
      </div>
    );
  }

  const { institute, faculties, courses, recentApplications, stats, admissionStats } = instituteData;
  const { 
    applicationData, 
    admissionData, 
    facultyData,
    applicationPieData,
    admissionPieData
  } = prepareChartData();
  
  const getStatusBadgeClass = (status) => {
    return `status-badge status-${status}`;
  };

  const COLORS = ['#FFC107', '#000000ff', '#DC3545', '#007BFF', '#6F42C1'];

  return (
    <div className="admin-institute-details">
      {/* All Modals */}
      {addFacultyModal}
      {editFacultyModal}
      {addCourseModal}
      {editCourseModal}
      
      {/* Message Modal */}
      <MessageModal
        show={messageModal.show}
        onClose={() => setMessageModal(prev => ({ ...prev, show: false }))}
        type={messageModal.type}
        title={messageModal.title}
        message={messageModal.message}
        onConfirm={messageModal.onConfirm}
      />
      
      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmModal.show}
        onClose={() => setConfirmModal(prev => ({ ...prev, show: false }))}
        type={confirmModal.type}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        isLoading={confirmModal.isLoading}
      />
      
      {/* Rejection Modal */}
      <RejectionModal
        show={showRejectionModal}
        onClose={() => setShowRejectionModal(false)}
        onConfirm={handleRejectConfirm}
        isLoading={actionLoading}
      />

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
        <div className="details-main">
          {/* Header */}
          <div className="details-header">
            <div className="header-top">
              <div>
                <h1>{institute.name}</h1>
                <div className="header-info">
                  <span className={getStatusBadgeClass(institute.status)}>
                    {institute.status === 'pending' ? 'Pending Review' : 
                     institute.status === 'approved' ? 'Approved' : 
                     institute.status === 'rejected' ? 'Rejected' : institute.status}
                  </span>
                  <span style={{ color: '#666' }}>• ID: {institute.id}</span>
                  <span style={{ color: '#666' }}>• Created: {formatDate(institute.created_at)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <Link 
                  to="/admin/institutes"
                  className="btn-secondary"
                >
                  Back to List
                </Link>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="quick-stats">
              <div className="quick-stat-item">
                <div className="quick-stat-number">{stats?.total_faculties || 0}</div>
                <div className="quick-stat-label">Faculties</div>
              </div>
              <div className="quick-stat-item">
                <div className="quick-stat-number">{stats?.total_courses || 0}</div>
                <div className="quick-stat-label">Courses</div>
              </div>
              <div className="quick-stat-item">
                <div className="quick-stat-number">{stats?.total_applications || 0}</div>
                <div className="quick-stat-label">Applications</div>
              </div>
              <div className="quick-stat-item">
                <div className="quick-stat-number">
                  {admissionStats?.total_decisions || 0}
                </div>
                <div className="quick-stat-label">Admission Decisions</div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="nav-tabs">
            <button
              onClick={() => setActiveTab('overview')}
              className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('faculties')}
              className={`tab-button ${activeTab === 'faculties' ? 'active' : ''}`}
            >
              Faculties ({faculties.length})
            </button>
            <button
              onClick={() => setActiveTab('courses')}
              className={`tab-button ${activeTab === 'courses' ? 'active' : ''}`}
            >
              Courses ({courses.length})
            </button>
            <button
              onClick={() => setActiveTab('applications')}
              className={`tab-button ${activeTab === 'applications' ? 'active' : ''}`}
            >
              Applications ({recentApplications.length})
            </button>
            <button
              onClick={() => setActiveTab('actions')}
              className={`tab-button ${activeTab === 'actions' ? 'active' : ''}`}
            >
              Management Actions
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`tab-button ${activeTab === 'analytics' ? 'active' : ''}`}
            >
              Analytics
            </button>
          </div>

          {/* Tab Content */}
          <div className="tab-content">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="overview-grid">
                {/* Left Column - Basic Info */}
                <div>
                  <h3 style={{ marginBottom: '20px', color: '#333' }}>Institute Information</h3>
                  
                  {institute.logo_url && (
                    <div style={{ marginBottom: '20px' }}>
                      <img 
                        src={institute.logo_url} 
                        alt={`${institute.name} logo`}
                        className="institute-logo"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  
                  <div className="info-card">
                    <table className="info-table">
                      <tbody>
                        <tr>
                          <td className="info-label">Email:</td>
                          <td>{institute.email}</td>
                        </tr>
                        <tr>
                          <td className="info-label">User Verified:</td>
                          <td>
                            <span style={{
                              color: institute.user_verified ? '#28a745' : '#dc3545',
                              fontWeight: 'bold'
                            }}>
                              {institute.user_verified ? '✓ Verified' : '✗ Not Verified'}
                            </span>
                          </td>
                        </tr>
                        {institute.description && (
                          <tr>
                            <td className="info-label">Description:</td>
                            <td>{institute.description}</td>
                          </tr>
                        )}
                        {institute.address && (
                          <tr>
                            <td className="info-label">Address:</td>
                            <td>{institute.address}</td>
                          </tr>
                        )}
                        {institute.city && (
                          <tr>
                            <td className="info-label">City:</td>
                            <td>{institute.city}</td>
                          </tr>
                        )}
                        {institute.phone && (
                          <tr>
                            <td className="info-label">Phone:</td>
                            <td>{institute.phone}</td>
                          </tr>
                        )}
                        {institute.website && (
                          <tr>
                            <td className="info-label">Website:</td>
                            <td>
                              <a href={institute.website} target="_blank" rel="noopener noreferrer" style={{ color: '#007bff' }}>
                                {institute.website}
                              </a>
                            </td>
                          </tr>
                        )}
                        {institute.institution_type && (
                          <tr>
                            <td className="info-label">Type:</td>
                            <td>{institute.institution_type}</td>
                          </tr>
                        )}
                        {institute.established_year && (
                          <tr>
                            <td className="info-label">Established:</td>
                            <td>{institute.established_year}</td>
                          </tr>
                        )}
                        {institute.admin_notes && (
                          <tr>
                            <td className="info-label">Admin Notes:</td>
                            <td>{institute.admin_notes}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Column - Statistics with Charts */}
                <div>
                  <h3 style={{ marginBottom: '20px', color: '#333' }}>Statistics</h3>
                  
                  {/* Application Status Chart */}
                  <div className="stats-container">
                    <h4 className="stats-header">Application Status</h4>
                    <div style={{ width: '100%', height: '280px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          {applicationPieData.length > 0 ? (
                            <>
                              <Pie
                                data={applicationPieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={5}
                                dataKey="value"
                                label={({ name, value }) => `${name}: ${value}`}
                              >
                                {applicationPieData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                              <Legend />
                            </>
                          ) : (
                            <>
                              <Pie
                                data={[{ name: 'No Data', value: 1 }]}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                dataKey="value"
                                fill="#e0e0e0"
                                stroke="#ccc"
                                strokeWidth={2}
                              />
                              <text
                                x="50%"
                                y="50%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#999"
                                fontSize="14"
                              >
                                No Applications
                              </text>
                            </>
                          )}
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Admission Decisions Chart */}
                  <div className="stats-container" style={{ marginTop: '24px' }}>
                    <h4 className="stats-header">Admission Decisions</h4>
                    <div style={{ width: '100%', height: '280px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          {admissionPieData.length > 0 ? (
                            <>
                              <Pie
                                data={admissionPieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={5}
                                dataKey="value"
                                label={({ name, value }) => `${name}: ${value}`}
                              >
                                {admissionPieData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip />
                              <Legend />
                            </>
                          ) : (
                            <>
                              <Pie
                                data={[{ name: 'No Data', value: 1 }]}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                dataKey="value"
                                fill="#e0e0e0"
                                stroke="#ccc"
                                strokeWidth={2}
                              />
                              <text
                                x="50%"
                                y="50%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#999"
                                fontSize="14"
                              >
                                No Decisions
                              </text>
                            </>
                          )}
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div style={{ marginTop: '24px' }}>
                    <h4 className="stats-header">Timeline</h4>
                    <div className="timeline">
                      <div className="timeline-item">
                        <span>Registered:</span>
                        <span>{formatDateTime(institute.user_created_at)}</span>
                      </div>
                      <div className="timeline-item">
                        <span>Profile Created:</span>
                        <span>{formatDateTime(institute.created_at)}</span>
                      </div>
                      {institute.updated_at && institute.updated_at !== institute.created_at && (
                        <div className="timeline-item">
                          <span>Last Updated:</span>
                          <span>{formatDateTime(institute.updated_at)}</span>
                        </div>
                      )}
                      {institute.approved_at && (
                        <div className="timeline-item">
                          <span>Approved:</span>
                          <span>{formatDateTime(institute.approved_at)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Analytics Tab */}
            {activeTab === 'analytics' && (
              <div className="analytics-tab">
                <h3 style={{ marginBottom: '20px', color: '#333' }}>Institute Analytics</h3>
                
                <div className="charts-grid">
                  {/* Application Status Bar Chart */}
                  <div className="chart-container">
                    <h4>Application Status Overview</h4>
                    <div style={{ height: '300px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={applicationData}
                          margin={{
                            top: 20,
                            right: 30,
                            left: 20,
                            bottom: 5,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="count" fill="#007BFF" name="Count" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Admission Decisions Bar Chart */}
                  <div className="chart-container">
                    <h4>Admission Decisions</h4>
                    <div style={{ height: '300px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={admissionData}
                          margin={{
                            top: 20,
                            right: 30,
                            left: 20,
                            bottom: 5,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="count" fill="#000000ff" name="Count" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Faculty Course Distribution */}
                  {facultyData.length > 0 && (
                    <div className="chart-container">
                      <h4>Courses per Faculty</h4>
                      <div style={{ height: '300px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={facultyData}
                            margin={{
                              top: 20,
                              right: 30,
                              left: 20,
                              bottom: 5,
                            }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="courses" fill="#161616ff" name="Number of Courses" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Performance Metrics */}
                  <div className="chart-container">
                    <h4>Performance Metrics</h4>
                    <div className="metrics-grid">
                      <div className="metric-item">
                        <div className="metric-label">Acceptance Rate</div>
                        <div className="metric-value">
                          {stats?.total_applications && stats.total_applications > 0 ? 
                            `${Math.round((stats.accepted_applications / stats.total_applications) * 100)}%` : 
                            '0%'}
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="metric-label">Decision Publish Rate</div>
                        <div className="metric-value">
                          {admissionStats?.total_decisions && admissionStats.total_decisions > 0 ?
                            `${Math.round((admissionStats.published_decisions / admissionStats.total_decisions) * 100)}%` :
                            '0%'}
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="metric-label">Avg Courses per Faculty</div>
                        <div className="metric-value">
                          {faculties.length > 0 ?
                            (courses.length / faculties.length).toFixed(1) : '0'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Faculties Tab */}
            {activeTab === 'faculties' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: '0', color: '#333' }}>Faculties ({faculties.length})</h3>
                  <button
                    onClick={handleOpenAddFaculty}
                    className="btn-primary"
                  >
                    + Add Faculty
                  </button>
                </div>
                
                {faculties.length === 0 ? (
                  <div className="empty-state">
                    No faculties found for this institute
                  </div>
                ) : (
                  <div className="faculties-grid">
                    {faculties.map(faculty => (
                      <div 
                        key={faculty.id}
                        className="faculty-card"
                      >
                        <h4 className="faculty-name">{faculty.name}                          <span className="course-count">
                            {faculty.course_count} Course{faculty.course_count !== 1 ? 's' : ''}
                          </span></h4>
                        {faculty.description && (
                          <p className="faculty-description">
                            {faculty.description}
                          </p>
                        )}
                        <div className="faculty-footer">
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleOpenEditFaculty(faculty)}
                              className="btn-secondary small"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleOpenAddCourse(faculty)}
                              className="btn-primary small"
                            >
                              Add Course
                            </button>
                            <button
                              onClick={() => handleDeleteFaculty(faculty.id, faculty.name)}
                              className="btn-danger small"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div>
                <h3 style={{ marginBottom: '20px', color: '#333' }}>Courses ({courses.length})</h3>
                
                {courses.length === 0 ? (
                  <div className="empty-state">
                    No courses found for this institute
                  </div>
                ) : (
                  <div className="courses-table-container">
                    <table className="courses-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Faculty</th>
                          <th>Fee</th>
                          <th>Seats</th>
                          <th>Created</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map(course => {
                          const faculty = faculties.find(f => f.id === course.faculty_id);
                          return (
                            <tr key={course.id}>
                              <td>
                                <div style={{ fontWeight: 'bold' }}>{course.name}</div>
                                {course.description && (
                                  <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                                    {course.description.length > 100 
                                      ? `${course.description.substring(0, 100)}...` 
                                      : course.description}
                                  </div>
                                )}
                                {course.featured_image && (
                                  <img 
                                    src={course.featured_image} 
                                    alt={course.name}
                                    className="course-image"
                                  />
                                )}
                              </td>
                              <td>{faculty?.name || 'Unknown'}</td>
                              <td>
                                {course.fee_amount ? `M${course.fee_amount.toLocaleString()}` : 'Free'}
                              </td>
                              <td>{course.seats_available || 'Unlimited'}</td>
                              <td>{formatDate(course.created_at)}</td>
                              <td>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    onClick={() => handleOpenEditCourse(course)}
                                    className="btn-secondary small"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCourse(course.id, course.name)}
                                    className="btn-danger small"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Applications Tab */}
            {activeTab === 'applications' && (
              <div>
                <h3 style={{ marginBottom: '20px', color: '#333' }}>Recent Applications ({recentApplications.length})</h3>
                
                {recentApplications.length === 0 ? (
                  <div className="empty-state">
                    No applications found for this institute
                  </div>
                ) : (
                  <div className="applications-table-container">
                    <table className="applications-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Course</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th>Documents</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentApplications.map(application => (
                          <tr key={application.id}>
                            <td>
                              <div style={{ fontWeight: 'bold' }}>{application.student_name}</div>
                              <div style={{ fontSize: '12px', color: '#666' }}>{application.student_email}</div>
                            </td>
                            <td>{application.course_name}</td>
                            <td>
                              <span className={`app-status-badge app-status-${application.status}`}>
                                {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                              </span>
                            </td>
                            <td>{formatDateTime(application.created_at)}</td>
                            <td>
                              {application.documents ? 'Yes' : 'No'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Actions Tab */}
            {activeTab === 'actions' && (
              <div>
                <h3 style={{ marginBottom: '20px', color: '#333' }}>Management Actions</h3>
                
                <div className="actions-grid">
                  {/* Status Management Card */}
                  <div className="action-card">
                    <h4>Status Management</h4>
                    <p style={{ margin: '0 0 20px 0', color: '#666', fontSize: '14px' }}>
                      Current status: <strong>{institute.status}</strong>
                    </p>
                    
                    <div className="action-buttons">
                      {institute.status !== 'approved' && (
                        <button
                          onClick={handleApprove}
                          disabled={actionLoading}
                          className="btn-primary"
                        >
                          {actionLoading ? 'Processing...' : 'Approve Institute'}
                        </button>
                      )}
                      
                      {institute.status !== 'rejected' && (
                        <button
                          onClick={handleReject}
                          disabled={actionLoading}
                          className="btn-warning"
                        >
                          {actionLoading ? 'Processing...' : 'Reject Institute'}
                        </button>
                      )}
                      
                      <div className="status-buttons">
                        <button
                          onClick={() => handleUpdateStatus('pending')}
                          disabled={actionLoading || institute.status === 'pending'}
                          className="btn-sm"
                          style={{
                            backgroundColor: institute.status === 'pending' ? '#6c757d' : '#ffc107',
                            color: institute.status === 'pending' ? 'white' : 'black',
                          }}
                        >
                          Set as Pending
                        </button>
                        <button
                          onClick={() => handleUpdateStatus('approved')}
                          disabled={actionLoading || institute.status === 'approved'}
                          className="btn-sm"
                          style={{
                            backgroundColor: institute.status === 'approved' ? '#6c757d' : '#28a745',
                            color: 'white',
                          }}
                        >
                          Set as Approved
                        </button>
                        <button
                          onClick={() => handleUpdateStatus('rejected')}
                          disabled={actionLoading || institute.status === 'rejected'}
                          className="btn-sm"
                          style={{
                            backgroundColor: institute.status === 'rejected' ? '#6c757d' : '#dc3545',
                            color: 'white',
                          }}
                        >
                          Set as Rejected
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Delete Institute Card */}
                  <div className="action-card delete-card">
                    <h4>Delete Institute</h4>
                    <p>
                      This action will permanently delete:
                      <ul style={{ margin: '10px 0 0 20px', padding: 0 }}>
                        <li>The institute record</li>
                        <li>All faculties ({faculties.length})</li>
                        <li>All courses ({courses.length})</li>
                        <li>All applications ({stats?.total_applications || 0})</li>
                        <li>All admission decisions</li>
                        <li>The user account</li>
                      </ul>
                      <strong>This action cannot be undone!</strong>
                    </p>
                    
                    <button
                      onClick={handleDelete}
                      disabled={actionLoading}
                      className="btn-danger"
                      style={{ width: '100%' }}
                    >
                      Delete Institute
                    </button>
                  </div>

                  {/* User Management Card */}
                  <div className="action-card user-card">
                    <h4>User Account</h4>
                    <p>
                      <strong>Email:</strong> {institute.email}<br/>
                      <strong>Verified:</strong> {institute.user_verified ? '✓ Yes' : '✗ No'}<br/>
                      <strong>Registered:</strong> {formatDateTime(institute.user_created_at)}
                    </p>
                    
                    <div className="action-buttons">
                      <button
                        onClick={() => {
                          window.location.href = `mailto:${institute.email}`;
                        }}
                        className="btn-secondary"
                      >
                        Email User
                      </button>
                      <button
                        onClick={() => {
                          showMessage('info', 'Coming Soon', 'User verification toggle feature is coming soon.');
                        }}
                        className="btn-secondary"
                      >
                        {institute.user_verified ? 'Revoke Verification' : 'Verify User'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Notes Section */}
                <div className="notes-section">
                  <h4>Important Notes</h4>
                  <ul>
                    <li>Approved institutes can add faculties, courses, and receive applications</li>
                    <li>Rejected institutes won't be visible to students</li>
                    <li>Pending institutes require admin review</li>
                    <li>Status changes trigger email notifications to the institute</li>
                    <li>Deletion is permanent and affects all related data</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="footer-actions">
            <div className="footer-info">
              Last updated: {formatDateTime(institute.updated_at || institute.created_at)}
            </div>
            <div className="footer-buttons">
              <button
                onClick={fetchInstituteDetails}
                className="btn-secondary"
              >
                Refresh Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}