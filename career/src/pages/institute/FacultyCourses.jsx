import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import { 
  FaEdit, 
  FaTrash, 
  FaPlus, 
  FaExclamationTriangle, 
  FaCog,
  FaCheck,
  FaTimes 
} from 'react-icons/fa';
import './FacultyCourses.css';

export default function FacultyCourses({ facultyId, onBack, onAddCourse, onEditCourse }) {
  const [faculty, setFaculty] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [showRequirementsModal, setShowRequirementsModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [savingRequirements, setSavingRequirements] = useState(false);

  const [newRequirement, setNewRequirement] = useState('');
  const [newRequirementType, setNewRequirementType] = useState('general');
  const [subjectName, setSubjectName] = useState('');
  const [subjectGrade, setSubjectGrade] = useState('');

  const gradeOptions = ['A', 'B', 'C', 'D', 'E', 'F', 'Pass', 'Merit', 'Distinction'];

  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }
    fetchFacultyAndCourses();
  }, [facultyId]);

  const fetchFacultyAndCourses = async () => {
    try {
      setLoading(true);
      const facultyResponse = await API.get(`/faculties/${facultyId}`);
      setFaculty(facultyResponse.data);

      const coursesResponse = await API.get(`/institutes/courses`);
      const facultyCourses = coursesResponse.data
        .filter(course => course.faculty_id === parseInt(facultyId))
        .map(course => ({
          ...course,
          featured_image: course.featured_image 
            ? `http://localhost:5000${course.featured_image}`
            : null,
          requirements: course.requirements || []
        }));

      setCourses(facultyCourses);
      
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = (id) => {
    setCourseToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmDeleteCourse = async () => {
    if (!courseToDelete) return;
    setDeleteLoading(true);

    try {
      await API.delete(`/courses/${courseToDelete}`);
      fetchFacultyAndCourses();
      setShowDeleteModal(false);
      setCourseToDelete(null);

    } catch (err) {
      alert('Failed to delete');
    }
    setDeleteLoading(false);
  };

  const handleManageRequirements = (course) => {
    setSelectedCourse(course);
    setRequirements(course.requirements || []);
    setShowRequirementsModal(true);
  };

  const addGeneralRequirement = () => {
    if (!newRequirement.trim()) return;

    setRequirements(prev => [...prev, {
      id: Date.now(),
      type: newRequirementType,
      text: newRequirement.trim(),
      required: true
    }]);

    setNewRequirement('');
  };

  const addSubjectRequirement = () => {
    if (!subjectName.trim() || !subjectGrade.trim()) return;

    setRequirements(prev => [...prev, {
      id: Date.now(),
      type: 'subject',
      subject: subjectName.trim(),
      grade: subjectGrade.trim(),
      text: `${subjectName}: Minimum ${subjectGrade}`,
      required: true
    }]);

    setSubjectName('');
    setSubjectGrade('');
  };

  const saveRequirements = async () => {
    setSavingRequirements(true);

    try {
      const cleaned = requirements.map(({ id, ...rest }) => rest);
      await API.put(`/courses/${selectedCourse.id}/requirements`, {
        requirements: cleaned
      });

      const updated = courses.map(c => 
        c.id === selectedCourse.id ? { ...c, requirements: cleaned } : c
      );

      setCourses(updated);
      setShowRequirementsModal(false);

    } catch (err) {
      alert('Failed to save requirements');
    }
    setSavingRequirements(false);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!faculty) return <div className="error">Faculty Not Found</div>;

  return (
    <div className="screen-container">

      {/* DELETE MODAL */}
      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="modal-content">

            <div className="modal-header">
              <FaExclamationTriangle className="warning-icon" />
              <h3>Confirm Delete</h3>
            </div>

            <div className="modal-body">
              <p>
                Are you sure you want to delete this course?
              </p>
            </div>

            <div className="modal-actions">
              <button className="cancel-button" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>

              <button 
                className="delete-confirm-button"
                onClick={confirmDeleteCourse}
              >
                {deleteLoading ? "Deleting..." : "Delete"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* REQUIREMENTS MODAL */}
      {showRequirementsModal && selectedCourse && (
        <div className="modal-overlay">
          <div className="modal-content requirements-modal">

            <div className="modal-header">
              <h3>Requirements — {selectedCourse.name}</h3>
            </div>

            <div className="modal-body">
              
              {/* GENERAL */}
              <div className="form-group">
                <label>General Requirement</label>
                <div className="requirement-input-group">

                  <select 
                    value={newRequirementType}
                    onChange={(e)=>setNewRequirementType(e.target.value)}
                  >
                    <option value="general">General</option>
                    <option value="document">Document</option>
                    <option value="test">Test Score</option>
                    <option value="other">Other</option>
                  </select>

                  <input
                    value={newRequirement}
                    onChange={(e)=>setNewRequirement(e.target.value)}
                    placeholder="Enter requirement"
                  />

                  <button onClick={addGeneralRequirement}>
                    <FaPlus /> Add
                  </button>

                </div>
              </div>

              {/* SUBJECT */}
              <div className="form-group">
                <label>Subject Requirement</label>

                <div className="subject-input-group">
                  <input
                    value={subjectName}
                    onChange={(e)=>setSubjectName(e.target.value)}
                    placeholder="Subject name"
                  />

                  <select
                    value={subjectGrade}
                    onChange={(e)=>setSubjectGrade(e.target.value)}
                  >
                    <option value="">Select grade</option>
                    {gradeOptions.map(g => <option key={g}>{g}</option>)}
                  </select>

                  <button onClick={addSubjectRequirement}>
                    <FaPlus /> Add
                  </button>
                </div>
              </div>

              {/* LIST */}
              <div className="requirements-list">
                <h4>Current Requirements ({requirements.length})</h4>

                {requirements.length === 0 ? (
                  <p className="no-requirements">No requirements added yet.</p>
                ) : (
                  <ul>
                    {requirements.map((req, i) => (
                      <li key={i} className="requirement-item">

                        <span className="req-type">{req.type}</span>
                        <span className="req-text">{req.text}</span>

                        <div className="req-actions">
                          <button
                            className={req.required ? "required-btn" : "optional-btn"}
                            onClick={() => {
                              const arr = [...requirements];
                              arr[i].required = !arr[i].required;
                              setRequirements(arr);
                            }}
                          >
                            {req.required ? <FaCheck /> : <FaTimes />}
                          </button>

                          <button
                            className="remove-requirement"
                            onClick={() => {
                              setRequirements(requirements.filter((_,x)=>x!==i))
                            }}
                          >
                            <FaTrash />
                          </button>
                        </div>

                      </li>
                    ))}
                  </ul>
                )}
              </div>

            </div>

            <div className="modal-actions">
              <button 
                className="cancel-button"
                onClick={() => setShowRequirementsModal(false)}
              >
                Cancel
              </button>

              <button 
                className="save-button"
                onClick={saveRequirements}
              >
                {savingRequirements ? "Saving..." : "Save"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="screen-header">
        <h1>Courses in {faculty.name}</h1>

        <div className="screen-actions">
          <button className="action-button" onClick={onAddCourse}>
            <FaPlus /> Add Course
          </button>

          <button className="back-button" onClick={onBack}>
            Back
          </button>
        </div>
      </div>

      {/* DESCRIPTION */}
      {faculty.description && (
        <p className="faculty-description">{faculty.description}</p>
      )}

      {/* LIST */}
      <div className="courses-section">
        <h2>Courses ({courses.length})</h2>

        {courses.length === 0 ? (
          <div className="empty-state">
            No courses yet.
            <button className="primary-button" onClick={onAddCourse}>
              <FaPlus /> Add First Course
            </button>
          </div>
        ) : (
          <div className="courses-grid">

            {courses.map(course => (
              <div className="course-card" key={course.id}>

                <div className="course-header">
                  <h3 className="course-name">{course.name}</h3>

                  <div className="course-actions-icons">

                    <button 
                      className="icon-button requirements"
                      onClick={() => handleManageRequirements(course)}
                    >
                      <FaCog />
                    </button>

                    <button 
                      className="icon-button edit"
                      onClick={() => onEditCourse(course.id)}
                    >
                      <FaEdit />
                    </button>

                    <button 
                      className="icon-button delete"
                      onClick={() => handleDeleteCourse(course.id)}
                    >
                      <FaTrash />
                    </button>

                  </div>
                </div>

                <div className="course-image-containerr">
                  {course.featured_image ? (
                    <img 
                      src={course.featured_image}
                      alt=""
                      className="course-imagee"
                    />
                  ) : (
                    <div className="course-image-placeholder">
                      <i className="fas fa-book"></i>
                      <span>No Image</span>
                    </div>
                  )}
                </div>

                <div className="course-content">
                  <p className="course-description">
                    {course.description || "No description."}
                  </p>

                  <div className="course-footer">
                    <span className={`status-badge ${course.is_active ? 'active' : 'inactive'}`}>
                      {course.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                </div>

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}
