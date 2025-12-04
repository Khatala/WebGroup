// src/pages/student/CoursesPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import './CoursesPage.css'; // We'll create this CSS file

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterInstitute, setFilterInstitute] = useState('');
  const [filterFaculty, setFilterFaculty] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await API.get('/courses');
      const coursesWithImages = response.data.map(course => ({
        ...course,
        featured_image: course.featured_image 
          ? `http://localhost:5000${course.featured_image}`
          : null
      }));
      setCourses(coursesWithImages);
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyForCourse = (courseId) => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token) {
      navigate(`/login?redirect=/student/apply/${courseId}`);
    } else {
      navigate(`/student/apply/${courseId}`);
    }
  };

  // Filter courses
  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.institute_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.faculty_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesInstitute = !filterInstitute || course.institute_name === filterInstitute;
    const matchesFaculty = !filterFaculty || course.faculty_name === filterFaculty;
    
    return matchesSearch && matchesInstitute && matchesFaculty;
  });

  // Get unique values for filters
  const uniqueInstitutes = [...new Set(courses.map(course => course.institute_name).filter(Boolean))];
  const uniqueFaculties = [...new Set(courses.map(course => course.faculty_name).filter(Boolean))];

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return 'Free';
    return `M ${amount.toLocaleString()}`;
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'Rolling Admissions';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="courses-page">
      <h2 className="page-title">All Courses</h2>
      
      {/* Search and Filter Section */}
      <div className="filters-container">
        <div className="search-input-container">
          <input
            type="text"
            placeholder="Search courses, institutions, or faculties..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <select
          value={filterInstitute}
          onChange={(e) => setFilterInstitute(e.target.value)}
          className="filter-select"
        >
          <option value="">All Institutions</option>
          {uniqueInstitutes.map(institute => (
            <option key={institute} value={institute}>{institute}</option>
          ))}
        </select>

        <select
          value={filterFaculty}
          onChange={(e) => setFilterFaculty(e.target.value)}
          className="filter-select"
        >
          <option value="">All Faculties</option>
          {uniqueFaculties.map(faculty => (
            <option key={faculty} value={faculty}>{faculty}</option>
          ))}
        </select>
        
        <button
          onClick={() => {
            setSearchTerm('');
            setFilterInstitute('');
            setFilterFaculty('');
          }}
          className="clear-filters-button"
        >
          Clear Filters
        </button>
      </div>

      {/* Results Count */}
      {!loading && (
        <p className="results-count">
          Showing {filteredCourses.length} of {courses.length} courses
        </p>
      )}
      
      {loading ? (
        <div className="loading-container">
          <p className="loading-text">Loading courses...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="empty-state">
          <p className="empty-text">
            {courses.length === 0 ? 'No courses available at the moment.' : 'No courses match your search criteria.'}
          </p>
        </div>
      ) : (
        <div className="courses-grid">
          {filteredCourses.map(course => {
            const isApplicationClosed = course.application_deadline && new Date(course.application_deadline) < new Date();
            
            return (
              <div key={course.id} className="course-card">
                {/* Course Image */}
                <div className="course-image-containerr">
                  {course.featured_image ? (
                    <img 
                      src={course.featured_image} 
                      alt={course.name}
                      className="course-imagee"
                    />
                  ) : (
                    <div className="course-image-placeholder">
                      <i className="fas fa-graduation-cap placeholder-icon"></i>
                      <span>No Image</span>
                    </div>
                  )}
                  
                  {/* Image Overlay Info */}
                  <div className="course-info-card">
                    <h4 className="course-name-small">{course.name}</h4>
                    <p className="course-fee">{formatCurrency(course.fee_amount)}</p>
                  </div>

                  {/* Application Status Badge */}
                  {isApplicationClosed && (
                    <div className="application-closed-badge">
                      Application Closed
                    </div>
                  )}
                </div>

                {/* Course Content */}
                <div className="course-content">
                  <h3 className="course-name-large">{course.name}</h3>
                  
                  <div className="course-details">
                    <p className="course-info">
                      <strong>Institution:</strong> {course.institute_name}
                    </p>
                    <p className="course-info">
                      <strong>Faculty:</strong> {course.faculty_name}
                    </p>
                    <p className="course-info">
                      <strong>Study Mode:</strong> {course.study_mode || 'Full-time'}
                    </p>
                    <p className="course-info">
                      <strong>Application Deadline:</strong> {formatDate(course.application_deadline)}
                    </p>
                  </div>

                  {course.description && (
                    <p className="course-description">
                      {course.description.length > 120 
                        ? `${course.description.substring(0, 120)}...` 
                        : course.description
                      }
                    </p>
                  )}

                  {/* Action Button */}
                  <div className="course-actions">
                    <button 
                      onClick={() => applyForCourse(course.id)}
                      className={`apply-button ${isApplicationClosed ? 'disabled' : ''}`}
                      disabled={isApplicationClosed}
                    >
                      {isApplicationClosed ? 'Application Closed' : 'Apply Now'}
                    </button>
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