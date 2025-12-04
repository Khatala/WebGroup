// src/pages/student/InstitutionsPage.jsx
import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../../api';

export default function InstitutionsPage() {
  const [institutes, setInstitutes] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleCards, setVisibleCards] = useState([]);
  const navigate = useNavigate();
  const cardRefs = useRef([]);

  useEffect(() => {
    fetchInstitutes();
    fetchAllCourses();
  }, []);

  useEffect(() => {
    if (institutes.length > 0) {
      // Initialize all cards as not visible
      setVisibleCards(new Array(institutes.length).fill(false));

      // Set up intersection observer for scroll animations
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

      // Observe all card elements
      cardRefs.current.forEach((card) => {
        if (card) observer.observe(card);
      });

      return () => observer.disconnect();
    }
  }, [institutes]);

  const fetchInstitutes = async () => {
    try {
      const response = await API.get('/institutes');
      const institutesWithFixedLogos = response.data.map(institute => ({
        ...institute,
        logo_url: institute.logo_url && !institute.logo_url.startsWith('http')
          ? `http://localhost:5000${institute.logo_url}`
          : institute.logo_url
      }));
      setInstitutes(institutesWithFixedLogos);
    } catch (error) {
      console.error('Error fetching institutes:', error);
    }
  };

  const fetchAllCourses = async () => {
    try {
      const response = await API.get('/courses');
      setAllCourses(response.data);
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

  const getInstituteCourses = (instituteName) => {
    return allCourses.filter(course => course.institute_name === instituteName);
  };

  const getRandomCourse = (instituteName) => {
    const instituteCourses = getInstituteCourses(instituteName);
    if (instituteCourses.length === 0) return null;

    const randomCourse = instituteCourses[Math.floor(Math.random() * instituteCourses.length)];
    return randomCourse;
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return 'Free';
    return `M ${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div>
        <h2 style={{
          fontSize: '32px',
          marginBottom: '30px',
          borderBottom: '2px solid #000',
          paddingBottom: '15px',
          fontFamily: 'Playfair Display, serif',
          fontWeight: '700'
        }}>
          Available Institutions
        </h2>
        <div style={{
          padding: '60px',
          textAlign: 'center',
          backgroundColor: '#f8f8f8',
          border: '1px solid #ddd',
          borderRadius: '12px'
        }}>
          <p style={{ fontSize: '18px', color: '#666', margin: '0', fontFamily: 'Merriweather, serif' }}>
            Discovering exceptional institutions for you...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{
        fontSize: '32px',
        marginBottom: '40px',
        borderBottom: '2px solid #000',
        paddingBottom: '15px',
        fontFamily: 'Playfair Display, serif',
        fontWeight: '700'
      }}>
        Available Institutions
      </h2>

      {institutes.length === 0 ? (
        <div style={{
          padding: '60px',
          textAlign: 'center',
          backgroundColor: '#f8f8f8',
          border: '1px solid #ddd',
          borderRadius: '12px'
        }}>
          <p style={{ fontSize: '18px', color: '#666', margin: '0', fontFamily: 'Merriweather, serif' }}>
            No institutions available at the moment.
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '30px'
        }}>
          {institutes.map((institute, index) => {
            const instituteCourses = getInstituteCourses(institute.name);
            const randomCourse = getRandomCourse(institute.name);
            const isVisible = visibleCards[index];

            return (
              <div
                key={institute.id}
                ref={el => cardRefs.current[index] = el}
                style={{
                  border: '2px solid #000',
                  borderRadius: '16px',
                  padding: '30px',
                  backgroundColor: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                  opacity: isVisible ? 1 : 0,
                  transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
                  transition: `all 0.6s ease ${index * 0.1}s`,
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Header with Logo and Basic Info */}
                <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                  {/* Institute Logo */}
                  <div style={{ flexShrink: 0 }}>
                    {institute.logo_url ? (
                      <img
                        src={institute.logo_url}
                        alt={`${institute.name} logo`}
                        style={{
                          width: '80px',
                          height: '80px',
                          borderRadius: '12px',
                          objectFit: 'cover',
                          border: '2px solid #e0e0e0'
                        }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '12px',
                      backgroundColor: '#f8f8f8',
                      display: institute.logo_url ? 'none' : 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid #e0e0e0',
                      color: '#666',
                      fontSize: '24px',
                      fontWeight: 'bold',
                      fontFamily: 'Playfair Display, serif'
                    }}>
                      {institute.name?.charAt(0) || 'I'}
                    </div>
                  </div>

                  <div style={{ flex: '1' }}>
                    <h3 style={{
                      margin: '0 0 12px 0',
                      fontSize: '22px',
                      fontWeight: '700',
                      fontFamily: 'Playfair Display, serif',
                      color: '#000',
                      lineHeight: '1.2'
                    }}>
                      {institute.name}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <p style={{ margin: '0', fontSize: '14px', fontFamily: 'Montserrat, sans-serif' }}>
                        <strong style={{ color: '#000' }}>Location:</strong> {institute.city || 'Lesotho'}
                      </p>
                      <p style={{ margin: '0', fontSize: '14px', fontFamily: 'Montserrat, sans-serif' }}>
                        <strong style={{ color: '#000' }}>Type:</strong> {institute.institution_type || 'University'}
                      </p>
                      <p style={{ margin: '0', fontSize: '14px', fontFamily: 'Montserrat, sans-serif' }}>
                        <strong style={{ color: '#000' }}>Courses Available:</strong> {institute.course_count || instituteCourses.length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {institute.description && (
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#f8f8f8',
                    borderRadius: '8px',
                    borderLeft: '3px solid #000'
                  }}>
                    <p style={{
                      margin: '0',
                      fontSize: '14px',
                      color: '#555',
                      fontFamily: 'Merriweather, serif',
                      lineHeight: '1.5'
                    }}>
                      {institute.description.length > 120 ?
                        institute.description.substring(0, 120) + '...' :
                        institute.description
                      }
                    </p>
                  </div>
                )}

                {/* Featured Course */}
                {randomCourse && (
                  <div style={{
                    padding: '20px',
                    backgroundColor: '#fff',
                    border: '2px solid #000',
                    borderRadius: '12px',
                    position: 'relative'
                  }}>
                    <div style={{
                      position: 'absolute',
                      top: '-12px',
                      left: '20px',
                      backgroundColor: '#000',
                      color: '#fff',
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: '600',
                      fontFamily: 'Montserrat, sans-serif'
                    }}>
                      FEATURED COURSE
                    </div>

                    <h4 style={{
                      margin: '8px 0 12px 0',
                      fontSize: '16px',
                      fontWeight: '600',
                      fontFamily: 'Playfair Display, serif',
                      color: '#000'
                    }}>
                      {randomCourse.name}
                    </h4>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <p style={{ margin: '0', fontSize: '13px', fontFamily: 'Montserrat, sans-serif' }}>
                        <strong>Faculty:</strong> {randomCourse.faculty_name}
                      </p>
                      <p style={{ margin: '0', fontSize: '13px', fontFamily: 'Montserrat, sans-serif' }}>
                        <strong>Fee:</strong> {formatCurrency(randomCourse.fee_amount)}
                      </p>
                      {randomCourse.description && (
                        <p style={{
                          margin: '8px 0 0 0',
                          fontSize: '12px',
                          color: '#666',
                          fontFamily: 'Merriweather, serif',
                          lineHeight: '1.4'
                        }}>
                          {randomCourse.description.length > 80 ?
                            randomCourse.description.substring(0, 80) + '...' :
                            randomCourse.description
                          }
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{
                  display: 'flex',
                  gap: '12px',
                  marginTop: 'auto',
                  paddingTop: '15px',
                  borderTop: '1px solid #e0e0e0'
                }}>
                  {randomCourse && (
                    <button
                      onClick={() => applyForCourse(randomCourse.id)}
                      style={{
                        flex: '1',
                        padding: '12px 20px',
                        backgroundColor: '#000',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600',
                        fontFamily: 'Montserrat, sans-serif',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = '#333';
                        e.target.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = '#000';
                        e.target.style.transform = 'translateY(0)';
                      }}
                    >
                      Apply Now
                    </button>
                  )}
                  <Link
                    to={`/student/dashboard/institutions/${institute.id}/courses`}
                    style={{
                      flex: '1',
                      padding: '12px 20px',
                      backgroundColor: 'transparent',
                      color: '#000',
                      textDecoration: 'none',
                      border: '2px solid #000',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '600',
                      fontFamily: 'Montserrat, sans-serif',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.backgroundColor = '#000';
                      e.target.style.color = '#fff';
                      e.target.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.backgroundColor = 'transparent';
                      e.target.style.color = '#000';
                      e.target.style.transform = 'translateY(0)';
                    }}
                  >
                    View Courses
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}