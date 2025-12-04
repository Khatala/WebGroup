// src/pages/institute/InstituteDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import AddFaculty from './AddFaculty';
import AddCourse from './AddCourse';
import FacultyCourses from './FacultyCourses';
import ViewApplications from './ViewApplications';
import InstituteProfile from './InstituteProfile';
import EditCourse from './EditCourse';
import ApplicationDetails from './ApplicationDetails';
import './InstituteDashboard.css';

// Import icons
import { FaEdit, FaTrash, FaEye, FaPlus, FaExclamationTriangle } from 'react-icons/fa';

export default function InstituteDashboard() {
  const [user, setUser] = useState(null);
  const [institute, setInstitute] = useState(null);
  const [stats, setStats] = useState(null);
  const [faculties, setFaculties] = useState([]);
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [selectedFacultyId, setSelectedFacultyId] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState(null); // NEW
  const [loading, setLoading] = useState(true);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: ''
  });
  
  // Delete confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [facultyToDelete, setFacultyToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!userData || !token || userData.role !== 'institute') {
      navigate('/login');
      return;
    }
    
    setUser(userData);
    fetchDashboardData();
  }, [navigate]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchInstitute(),
        fetchStats(),
        fetchFaculties()
      ]);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchInstitute = async () => {
    try {
      const response = await API.get('/institutes/my-institute');
      const instituteData = response.data;
      
      if (instituteData.logo_url && !instituteData.logo_url.startsWith('http')) {
        instituteData.logo_url = `http://localhost:5000${instituteData.logo_url}`;
      }
      
      setInstitute(instituteData);
    } catch (error) {
      console.error('Error fetching institute:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await API.get('/institutes/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats(null);
    }
  };

  const fetchFaculties = async () => {
    try {
      const response = await API.get('/institutes/my-faculties');
      setFaculties(response.data);
    } catch (error) {
      console.error('Error fetching faculties:', error);
      setFaculties([]);
    }
  };

  const handleFacultyClick = (facultyId) => {
    setSelectedFacultyId(facultyId);
    setActiveScreen('faculty-courses');
  };

  const handleAddCourseToFaculty = (facultyId) => {
    setSelectedFacultyId(facultyId);
    setActiveScreen('add-course');
  };

  const handleEditCourse = (courseId) => {
    setSelectedCourseId(courseId);
    setActiveScreen('edit-course');
  };

  // NEW: Handle viewing application details
  const handleViewApplicationDetails = (applicationId) => {
    setSelectedApplicationId(applicationId);
    setActiveScreen('application-details');
  };

  const handleEditFaculty = (faculty) => {
    setEditingFaculty(faculty.id);
    setEditFormData({
      name: faculty.name,
      description: faculty.description || ''
    });
  };

  const handleCancelEdit = () => {
    setEditingFaculty(null);
    setEditFormData({
      name: '',
      description: ''
    });
  };

  const handleUpdateFaculty = async (facultyId) => {
    try {
      await API.put(`/faculties/${facultyId}`, editFormData);
      setEditingFaculty(null);
      fetchFaculties();
    } catch (error) {
      console.error('Error updating faculty:', error);
    }
  };

  const handleDeleteFaculty = (facultyId) => {
    setFacultyToDelete(facultyId);
    setShowDeleteModal(true);
  };

  const confirmDeleteFaculty = async () => {
    if (!facultyToDelete) return;
    
    setDeleteLoading(true);
    try {
      await API.delete(`/faculties/${facultyToDelete}`);
      setShowDeleteModal(false);
      setFacultyToDelete(null);
      fetchFaculties();
    } catch (error) {
      console.error('Error deleting faculty:', error);
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDeleteFaculty = () => {
    setShowDeleteModal(false);
    setFacultyToDelete(null);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const DeleteConfirmationModal = () => {
    if (!showDeleteModal) return null;

    const faculty = faculties.find(f => f.id === facultyToDelete);

    return (
      <div className="modal">
        <div className="modal-content">
          <div className="modal-header">
            <FaExclamationTriangle />
            <h3>Delete Faculty</h3>
          </div>
          
          <div className="modal-body">
            <p>
              Are you sure you want to delete <strong>"{faculty?.name}"</strong>?
            </p>
            <p>
              This action cannot be undone. This will permanently delete the faculty 
              and all courses associated with it.
            </p>
          </div>
          
          <div className="modal-actions">
            <button 
              onClick={cancelDeleteFaculty}
              disabled={deleteLoading}
            >
              Cancel
            </button>
            <button 
              onClick={confirmDeleteFaculty}
              disabled={deleteLoading}
            >
              {deleteLoading ? 'Deleting...' : 'Yes, Delete'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return (
          <div className="dashboard-main">
            <h1>Institute Dashboard</h1>
            <p>Welcome, {institute?.name || user?.email}</p>
            
            {stats && (
              <div className="stats">
                <div className="stat">
                  <h3>Total Applications</h3>
                  <p>{stats.total_applications}</p>
                </div>
                <div className="stat">
                  <h3>Accepted</h3>
                  <p>{stats.accepted}</p>
                </div>
                <div className="stat">
                  <h3>Rejected</h3>
                  <p>{stats.rejected}</p>
                </div>
              </div>
            )}

            <div className="faculties">
              <div className="faculties-header">
                <h2>Your Faculties</h2>
                <button onClick={() => setActiveScreen('add-faculty')}>
                  Add Faculty
                </button>
              </div>
              
              {faculties.length === 0 ? (
                <div className="empty">
                  <p>No faculties created yet.</p>
                  <button onClick={() => setActiveScreen('add-faculty')}>
                    <FaPlus />
                    Create Your First Faculty
                  </button>
                </div>
              ) : (
                <div className="faculties-list">
                  {faculties.map(faculty => (
                    <div key={faculty.id} className="faculty">
                      {editingFaculty === faculty.id ? (
                        <div className="faculty-edit">
                          <div>
                            <input
                              type="text"
                              value={editFormData.name}
                              onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                              placeholder="Faculty name"
                            />
                          </div>
                          <div>
                            <textarea
                              value={editFormData.description}
                              onChange={(e) => setEditFormData({...editFormData, description: e.target.value})}
                              placeholder="Faculty description"
                              rows="3"
                            />
                          </div>
                          <div className="edit-buttons">
                            <button onClick={() => handleUpdateFaculty(faculty.id)}>
                              Save
                            </button>
                            <button onClick={handleCancelEdit}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="faculty-top">
                            <h3>{faculty.name}</h3>
                            <div className="faculty-icons">
                              <button onClick={() => handleFacultyClick(faculty.id)}>
                                <FaEye />
                              </button>
                              <button onClick={() => handleEditFaculty(faculty)}>
                                <FaEdit />
                              </button>
                              <button onClick={() => handleDeleteFaculty(faculty.id)}>
                                <FaTrash />
                              </button>
                            </div>
                          </div>
                          
                          <div className="faculty-middle">
                            {faculty.description && (
                              <p>{faculty.description}</p>
                            )}
                          </div>
                          
                          <div className="faculty-bottom">
                            <div className="faculty-buttons">
                              <button onClick={() => handleFacultyClick(faculty.id)}>
                                View Courses
                              </button>
                              <button onClick={() => handleAddCourseToFaculty(faculty.id)}>
                                Add Course
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case 'add-faculty':
        return (
          <div className="dashboard-main">
            <AddFaculty 
              onSuccess={() => {
                setActiveScreen('dashboard');
                fetchFaculties();
              }}
              onCancel={() => setActiveScreen('dashboard')}
            />
          </div>
        );

      case 'add-course':
        return (
          <div className="dashboard-main">
            <AddCourse 
              facultyId={selectedFacultyId}
              onSuccess={() => {
                setActiveScreen('faculty-courses');
              }}
              onCancel={() => setActiveScreen('dashboard')}
            />
          </div>
        );

      case 'faculty-courses':
        return (
          <div className="dashboard-main">
            <FacultyCourses 
              facultyId={selectedFacultyId}
              onBack={() => setActiveScreen('dashboard')}
              onAddCourse={() => handleAddCourseToFaculty(selectedFacultyId)}
              onEditCourse={handleEditCourse}
            />
          </div>
        );

      case 'edit-course':
        return (
          <div className="dashboard-main">
            <EditCourse 
              courseId={selectedCourseId}
              onSuccess={() => {
                setActiveScreen('faculty-courses');
              }}
              onCancel={() => setActiveScreen('faculty-courses')}
            />
          </div>
        );

      case 'applications':
        return (
          <div className="dashboard-main">
            <ViewApplications 
              onBack={() => setActiveScreen('dashboard')}
              onViewApplicationDetails={handleViewApplicationDetails} // NEW
            />
          </div>
        );

      case 'application-details': // NEW SCREEN
        return (
          <div className="dashboard-main">
            <ApplicationDetails 
              applicationId={selectedApplicationId}
              onBack={() => {
                setActiveScreen('applications');
                setSelectedApplicationId(null);
              }}
              onMakeDecision={(applicationId, decision, notes) => {
                // After making decision, go back to applications
                setActiveScreen('applications');
                setSelectedApplicationId(null);
              }}
            />
          </div>
        );

      case 'profile':
        return (
          <div className="dashboard-main">
            <InstituteProfile 
              onBack={() => setActiveScreen('dashboard')}
            />
          </div>
        );

      default:
        return (
          <div className="dashboard-main">
            <h1>Dashboard</h1>
            <p>Select an option from the sidebar</p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="institute-dashboard">
      <DeleteConfirmationModal />

      <div className="sidebar">
        <div className="sidebar-top">
          {institute?.logo_url ? (
            <img 
              src={institute.logo_url} 
              alt={`${institute.name} logo`}
              className="logo"
              onError={(e) => {
                console.error('Logo failed to load:', institute.logo_url);
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <div className="logo-placeholder">
              {institute?.name?.charAt(0) || 'I'}
            </div>
          )}
          <h2>{institute?.name || 'Institute'}</h2>
          <p>Dashboard</p>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={activeScreen === 'dashboard' ? 'active' : ''}
            onClick={() => setActiveScreen('dashboard')}
          >
            Dashboard
          </button>
          
          <button 
            className={activeScreen === 'applications' ? 'active' : ''}
            onClick={() => setActiveScreen('applications')}
          >
            Applications
          </button>
          
          <div className="nav-group">
            <h4>Management</h4>
            <button 
              className={activeScreen === 'add-faculty' ? 'active' : ''}
              onClick={() => setActiveScreen('add-faculty')}
            >
              Add Faculty
            </button>
            <button 
              className={activeScreen === 'add-course' ? 'active' : ''}
              onClick={() => setActiveScreen('add-course')}
            >
              Add Course
            </button>
          </div>

          <div className="nav-group">
            <h4>Settings</h4>
            <button 
              className={activeScreen === 'profile' ? 'active' : ''}
              onClick={() => setActiveScreen('profile')}
            >
              Profile
            </button>
          </div>
        </nav>
        
        <div className="sidebar-bottom">
          <button onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      <div className="main-area">
        {renderScreen()}
      </div>
    </div>
  );
}