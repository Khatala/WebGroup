// src/pages/Landing.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import './Landing.css';

export default function Landing() {
  const [featuredFaculties, setFeaturedFaculties] = useState([]);
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  const heroSlides = [
    {
      image: "/images/man.png",
      title: "Find Your Perfect Career Path",
      subtitle: "Discover personalized educational opportunities that match your skills, interests, and career aspirations in Lesotho.",
      buttonText: "Explore Careers"
    },
    {
      image: "/images/grats.png", 
      title: "Achieve Your Academic Dreams",
      subtitle: "Join thousands of successful graduates who transformed their futures through our comprehensive education portal.",
      buttonText: "Start Your Journey"
    }
  ];

  useEffect(() => {
    fetchFeaturedFaculties();
    fetchFeaturedCourses();
    
    // Auto-rotate slides every 10 seconds
    const slideInterval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 10000);

    return () => clearInterval(slideInterval);
  }, []);

  const fetchFeaturedFaculties = async () => {
    try {
      const facultiesResponse = await API.get('/faculties/featured');
      
      const facultiesWithImages = facultiesResponse.data.map(faculty => ({
        ...faculty,
        featured_image: faculty.featured_image 
          ? `http://localhost:5000${faculty.featured_image}`
          : null,
        course_count: faculty.course_count || Math.floor(Math.random() * 20) + 5
      }));
      
      setFeaturedFaculties(facultiesWithImages.slice(0, 4));
      
    } catch (error) {
      console.error('Error fetching featured faculties:', error);
      setFeaturedFaculties([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeaturedCourses = async () => {
    try {
      const coursesResponse = await API.get('/courses/featured');
      
      const randomCourses = coursesResponse.data
        .sort(() => 0.5 - Math.random())
        .slice(0, 3)
        .map(course => ({
          ...course,
          featured_image: course.featured_image 
            ? `http://localhost:5000${course.featured_image}`
            : null,
        }));
      
      setFeaturedCourses(randomCourses);
      
    } catch (error) {
      console.error('Error fetching featured courses:', error);
      setFeaturedCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  };

  const formatCurrency = (amount, currency, symbol) => {
    if (!amount) return 'Free';
    return `${symbol || currency || 'M'} ${amount.toLocaleString()}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Rolling Admissions';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  return (
    <div className="landing-container">
      <Navbar />
      
      {/* Hero Section */}
      <div className="hero-section-full">
        <div className="hero-overlay"></div>
        
        <div className="hero-content">
          {/* Text Content */}
          <div className="hero-text">
            <div className="text-slider">
              {heroSlides.map((slide, index) => (
                <div 
                  key={index}
                  className={`text-slide ${index === currentSlide ? 'active' : ''}`}
                >
                  <h1 className="hero-title">
                    {slide.title}
                  </h1>
                  <p className="hero-subtitle">
                    {slide.subtitle}
                  </p>
                  <div className="hero-buttons">
                    <Link to="/login" className="login-button">
                      Login
                    </Link>
                    <Link to="/register" className="register-button">
                      {slide.buttonText}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Image Slider */}
          <div className="hero-image-container">
            <div className="image-slider">
              {heroSlides.map((slide, index) => (
                <img 
                  key={index}
                  src={slide.image} 
                  alt={slide.title}
                  className={`hero-animated-image ${index === currentSlide ? 'active' : ''}`}
                />
              ))}
            </div>
            
            {/* Slide Indicators */}
            <div className="slide-indicators">
              {heroSlides.map((_, index) => (
                <button
                  key={index}
                  className={`indicator ${index === currentSlide ? 'active' : ''}`}
                  onClick={() => goToSlide(index)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="landing-content">
        {/* Featured Faculties Section */}
        <div className="content-container" style={{ marginBottom: '60px' }}>
          <h2 className="section-title">Explore Academic Faculties</h2>
          
          {loading ? (
            <div className="loading-container">
              <p className="loading-text">Discovering exceptional faculties for you...</p>
            </div>
          ) : featuredFaculties.length === 0 ? (
            <div className="empty-state">
              <p className="empty-text">No faculties available at the moment.</p>
              <p className="empty-subtext">
                We're continuously updating our database. Check back later 
                or <Link to="/login" style={{ color: '#000', fontWeight: 'bold' }}>login</Link> to explore 
                our full catalog of educational opportunities.
              </p>
            </div>
          ) : (
<div className="faculties-grid">
  {featuredFaculties.map((faculty, index) => {
    // Assign card types based on position
    let cardType = '';
    if (index === 0) cardType = 'large-card';
    else if (index === 1) cardType = 'tall-card';
    else cardType = 'small-card';

    return (
      <div key={faculty.id} className={`faculty-card ${cardType}`}>
        {faculty.featured_image ? (
          <div className="faculty-image-container">
            <img 
              src={faculty.featured_image} 
              alt={faculty.name}
              className="faculty-image"
            />
            <div className="faculty-info-card">
              <h4 className="faculty-name-small">{faculty.name}</h4>
              <p className="course-count">{faculty.course_count} Courses Available</p>
            </div>
          </div>
        ) : (
          <div className="faculty-image-container">
            <div className="image-placeholder faculty-image-placeholder">
              <i className="fas fa-university placeholder-icon"></i>
              <span>No Image</span>
            </div>
            <div className="faculty-info-card">
              <h4 className="faculty-name-small">{faculty.name}</h4>
              <p className="course-count">{faculty.course_count} Courses Available</p>
            </div>
          </div>
        )}
        
        <div className="faculty-content">
          <h3 className="faculty-name-large">{faculty.name}</h3>
          <p className="faculty-info"><strong>Institution:</strong> {faculty.institute_name}</p>
          {faculty.description && index < 2 && ( // Show description only on first two cards
            <p className="faculty-description">
              {faculty.description.length > 120 
                ? `${faculty.description.substring(0, 120)}...` 
                : faculty.description
              }
            </p>
          )}
        </div>
      </div>
    );
  })}
</div>
          )}
        </div>

        {/* Featured Courses Section */}
        <div className="content-container" style={{ marginBottom: '60px' }}>
          <h2 className="section-title">Featured Courses</h2>
          
          {coursesLoading ? (
            <div className="loading-container">
              <p className="loading-text">Discovering exciting courses for you...</p>
            </div>
          ) : featuredCourses.length === 0 ? (
            <div className="empty-state">
              <p className="empty-text">No featured courses available at the moment.</p>
              <p className="empty-subtext">
                Check back later for new course offerings.
              </p>
            </div>
          ) : (
            <div className="courses-grid">
              {featuredCourses.map(course => (
                <div key={course.id} className="course-card">
                  {course.featured_image ? (
                    <div className="course-image-containerr">
                      <img 
                        src={course.featured_image} 
                        alt={course.course_name}
                        className="course-imagee"
                      />
                      <div className="course-info-card">
                        <h4 className="course-name-small">{course.course_name}</h4>
                        <p className="course-fee">{formatCurrency(course.fee_amount, course.fee_currency, course.currency_symbol)}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="course-image-container">
                      <div className="image-placeholder course-image-placeholder">
                        <i className="fas fa-graduation-cap placeholder-icon"></i>
                        <span>No Image</span>
                      </div>
                      <div className="course-info-card">
                        <h4 className="course-name-small">{course.course_name}</h4>
                        <p className="course-fee">{formatCurrency(course.fee_amount, course.fee_currency, course.currency_symbol)}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="course-content">
                    <h3 className="course-name-large"> {course.institute_name}</h3>
                    
                    {course.description && (
                      <p className="course-description">
                        {course.description.length > 120 
                          ? `${course.description.substring(0, 120)}...` 
                          : course.description
                        }
                      </p>
                    )}
                    
                    <div className="course-actions">
                      <Link to={`/courses/${course.id}`} className="course-details-button">
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Why Choose Section */}
        <div className="content-container why-choose-section">
          <div className="why-choose-content">
            <div className="why-choose-image">
              <img 
                src="/images/why.jpg" 
                alt="Graduation celebration" 
                className="graduation-image"
              />
            </div>
            <div className="why-choose-text">
              <h3 className="why-choose-title">Why Choose Our Education Portal?</h3>
              <ul className="benefits-list">
                <li className="benefit-item">
                  <span className="bullet">•</span>
                  <div className="benefit-content">
                    <strong>Comprehensive Database</strong>
                    <span>Access all higher education institutions across Lesotho, from universities and colleges to technical training centers</span>
                  </div>
                </li>
                <li className="benefit-item">
                  <span className="bullet">•</span>
                  <div className="benefit-content">
                    <strong>Intelligent Course Matching</strong>
                    <span>Find programs that align with your academic qualifications, interests, and career aspirations</span>
                  </div>
                </li>
                <li className="benefit-item">
                  <span className="bullet">•</span>
                  <div className="benefit-content">
                    <strong>Streamlined Applications</strong>
                    <span>Apply to multiple institutions through a single platform, saving time and effort</span>
                  </div>
                </li>
                <li className="benefit-item">
                  <span className="bullet">•</span>
                  <div className="benefit-content">
                    <strong>Real-time Tracking</strong>
                    <span>Stay updated on your admission status and important deadlines throughout the academic year</span>
                  </div>
                </li>
                <li className="benefit-item">
                  <span className="bullet">•</span>
                  <div className="benefit-content">
                    <strong>Direct Communication</strong>
                    <span>Connect directly with educational institutions to ask questions and build relationships</span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Call to Action Section */}
        <div className="content-container cta-section">
          <h3 className="cta-title">Ready to Embark on Your Educational Journey?</h3>
          <p className="cta-text">
            Join thousands of ambitious students across Lesotho who have discovered their ideal career paths 
            and transformed their futures through our comprehensive education portal. Whether you're seeking 
            undergraduate degrees, postgraduate studies, or specialized vocational training, we provide the 
            tools and resources to help you make the right educational choices for your unique aspirations 
            and talents.
          </p>
          <div className="cta-buttons">
            <Link to="/register" className="register-now-button">
              Begin Your Journey
            </Link>
            <Link to="/login" className="login-cta-button">
              Access Your Account
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}