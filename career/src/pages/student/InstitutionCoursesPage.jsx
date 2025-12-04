// src/pages/student/InstitutionCoursesPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import API from '../../api';
import styles from './InstitutionCoursesPage.module.css';

export default function InstitutionCoursesPage() {
  const { institutionId } = useParams();
  const [institution, setInstitution] = useState(null);
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [visibleCards, setVisibleCards] = useState([]);
  const navigate = useNavigate();
  const cardRefs = useRef([]);

  console.log('Institution ID:', institutionId);

  useEffect(() => {
    if (institutionId) {
      fetchInstitutionData();
    } else {
      setError('No institution ID provided');
      setLoading(false);
    }
  }, [institutionId]);

  useEffect(() => {
    if (institution) {
      fetchInstitutionCourses();
    }
  }, [institution]);

  useEffect(() => {
    if (courses.length > 0) {
      filterCourses();
    } else {
      setFilteredCourses([]);
    }
  }, [courses, searchTerm, facultyFilter]);

  useEffect(() => {
    if (filteredCourses.length > 0) {
      setVisibleCards(new Array(filteredCourses.length).fill(false));
      
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const index = cardRefs.current.indexOf(entry.target);
              if (index !== -1) {
                setVisibleCards(prev => {
                  const newVisible = [...prev];
                  newVisible[index] = true;
                  return newVisible;
                });
              }
            }
          });
        },
        { 
          threshold: 0.1,
          rootMargin: '50px'
        }
      );

      cardRefs.current.forEach((card) => {
        if (card) observer.observe(card);
      });

      return () => observer.disconnect();
    }
  }, [filteredCourses]);

  const fetchInstitutionData = async () => {
    try {
      console.log('Fetching institution data for ID:', institutionId);
      const response = await API.get(`/institutes/${institutionId}`);
      console.log('Institution response:', response.data);
      
      if (response.data) {
        const institute = response.data;
        institute.logo_url = institute.logo_url && !institute.logo_url.startsWith('http') 
          ? `http://localhost:5000${institute.logo_url}`
          : institute.logo_url;
        setInstitution(institute);
      } else {
        setError('Institution not found');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching institution:', error);
      setError('Failed to load institution data');
      setLoading(false);
    }
  };

  const fetchInstitutionCourses = async () => {
    try {
      console.log('Fetching all courses...');
      const response = await API.get('/courses');
      console.log('All courses:', response.data);
      
      const allCourses = response.data;
      
      let institutionCourses = allCourses.filter(course => {
        if (course.institute_id == institutionId) return true;
        if (course.institute_name === institution?.name) return true;
        if (course.institute && course.institute.id == institutionId) return true;
        if (course.institute && course.institute.name === institution?.name) return true;
        return false;
      });

      console.log('Filtered courses for institution:', institutionCourses);
      console.log('Institution name:', institution?.name);
      console.log('Institution ID:', institutionId);
      
      if (institutionCourses.length === 0) {
        console.log('No courses found with direct filtering. Showing all courses for debugging:');
        console.log('All courses institute IDs:', allCourses.map(c => ({ id: c.id, institute_id: c.institute_id, institute_name: c.institute_name })));
      }
      
      setCourses(institutionCourses);
    } catch (error) {
      console.error('Error fetching courses:', error);
      setError('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.faculty_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (facultyFilter) {
      filtered = filtered.filter(course => course.faculty_name === facultyFilter);
    }

    setFilteredCourses(filtered);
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

  const faculties = [...new Set(courses.map(course => course.faculty_name).filter(Boolean))];

  const formatCurrency = (amount) => {
    if (!amount) return 'Free';
    return `M ${amount.toLocaleString()}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Rolling Admissions';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h3 className={styles.errorTitle}>Error</h3>
        <p className={styles.errorMessage}>{error}</p>
        <Link 
          to="/student/dashboard/institutions"
          className={styles.backButton}
        >
          Back to Institutions
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <p className={styles.loadingMessage}>Loading courses...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.header}>
        {institution?.logo_url ? (
          <img 
            src={institution.logo_url} 
            alt={`${institution.name} logo`}
            className={styles.logo}
          />
        ) : (
          <div className={styles.logoPlaceholder}>
            {institution?.name?.charAt(0) || 'I'}
          </div>
        )}
        
        <div className={styles.headerInfo}>
          <h1 className={styles.institutionName}>
            {institution?.name || 'Institution'}
          </h1>
          <div className={styles.institutionDetails}>
            <p className={styles.detailItem}>
              <strong>Location:</strong> {institution?.city || 'Lesotho'}
            </p>
            <p className={styles.detailItem}>
              <strong>Type:</strong> {institution?.institution_type || 'University'}
            </p>
            <p className={styles.detailItem}>
              <strong>Total Courses:</strong> {courses.length}
            </p>
          </div>
        </div>

        <Link 
          to="/student/dashboard/institutions"
          className={styles.backLink}
        >
          ← Back to Institutions
        </Link>
      </div>

      {/* Debug Info - Remove this in production */}
      {courses.length === 0 && (
        <div className={styles.debugInfo}>
          <p>
            <strong>Debug Info:</strong> Institution ID: {institutionId}, Institution Name: {institution?.name}, 
            Found {courses.length} courses. Check browser console for detailed course data.
          </p>
        </div>
      )}

      {/* Filters Section */}
      {courses.length > 0 && (
        <>
          <div className={styles.filtersContainer}>
            <div className={styles.searchInputContainer}>
              <input
                type="text"
                placeholder="Search courses by name, description, or faculty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
            </div>
            
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className={styles.facultySelect}
            >
              <option value="">All Faculties</option>
              {faculties.map(faculty => (
                <option key={faculty} value={faculty}>{faculty}</option>
              ))}
            </select>
          </div>

          {/* Results Count */}
          <div className={styles.resultsCount}>
            <p>
              Showing {filteredCourses.length} of {courses.length} courses
            </p>
          </div>
        </>
      )}

      {/* Courses Grid */}
      {filteredCourses.length === 0 ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyMessage}>
            {courses.length === 0 ? 'No courses available for this institution.' : 'No courses match your search criteria.'}
          </p>
          {courses.length === 0 && (
            <div className={styles.emptyHint}>
              <p>
                Check that courses are properly associated with this institution in the database.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.coursesGrid}>
          {filteredCourses.map((course, index) => {
            const isVisible = visibleCards[index];
            
            return (
              <div 
                key={course.id} 
                ref={el => cardRefs.current[index] = el}
                className={`${styles.courseCard} ${isVisible ? styles.visible : ''}`}
                style={{ transitionDelay: `${index * 0.1}s` }}
              >
                {/* Course Image */}
                <div className={styles.courseImageContainer}>
                  {course.featured_image ? (
                    <img 
                      src={course.featured_image.startsWith('http') 
                        ? course.featured_image 
                        : `http://localhost:5000${course.featured_image}`
                      } 
                      alt={course.name || 'Course image'}
                      className={styles.courseImage}
                    />
                  ) : (
                    <div className={styles.courseImagePlaceholder}>
                      <i className="fas fa-graduation-cap"></i>
                      <span>No Image</span>
                    </div>
                  )}
                </div>

                {/* Course Header */}
                <div className={styles.courseHeader}>
                  <h3 className={styles.courseName}>
                    {course.name || 'Unnamed Course'}
                  </h3>
                  
                  <div className={styles.courseMeta}>
                    <span className={styles.facultyBadge}>
                      {course.faculty_name || 'General'}
                    </span>
                    
                    <span className={styles.courseFee}>
                      {formatCurrency(course.fee_amount)}
                    </span>
                  </div>
                </div>

                {/* Course Details */}
                <div className={styles.courseDetails}>
                  <p className={styles.detail}>
                    <strong>Study Mode:</strong> {course.study_mode || 'Full-time'}
                  </p>
                  <p className={styles.detail}>
                    <strong>Duration:</strong> {course.duration || 'Not specified'}
                  </p>
                  <p className={styles.detail}>
                    <strong>Application Deadline:</strong> {formatDate(course.application_deadline)}
                  </p>
                </div>

                {/* Course Description */}
                {course.description && (
                  <div className={styles.descriptionContainer}>
                    <p className={styles.courseDescription}>
                      {course.description.length > 120 ? 
                        course.description.substring(0, 120) + '...' : 
                        course.description
                      }
                    </p>
                  </div>
                )}

                {/* Action Button */}
                <button 
                  onClick={() => applyForCourse(course.id)}
                  className={styles.applyButton}
                >
                  Apply for this Course
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}