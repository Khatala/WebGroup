// src/components/Navbar.jsx
import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function Navbar() {
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const controlNavbar = () => {
      if (typeof window !== 'undefined') {
        const currentScrollY = window.scrollY;
        
        if (currentScrollY > lastScrollY && currentScrollY > 100) {
          // Scrolling down & past 100px - hide navbar
          setIsVisible(false);
        } else if (currentScrollY < lastScrollY) {
          // Scrolling up - show navbar
          setIsVisible(true);
        }
        
        setLastScrollY(currentScrollY);
      }
    };

    window.addEventListener('scroll', controlNavbar);

    return () => {
      window.removeEventListener('scroll', controlNavbar);
    };
  }, [lastScrollY]);

  const navStyle = {
    backgroundColor: '#000',
    padding: '0',
    height: '80px',
    borderBottom: '2px solid #000',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
    position: 'fixed',
    top: isVisible ? '0' : '-80px',
    zIndex: 1000,
    width: '100%',
    transition: 'top 0.3s ease-in-out'
  };

  const containerStyle = {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 20px',
    height: '100%'
  };

  const logoStyle = {
    color: '#fff',
    textDecoration: 'none',
    fontSize: '28px',
    fontWeight: 'bold',
    padding: '10px 0',
    display: 'block',
    letterSpacing: '0.5px',
    transition: 'all 0.3s ease'
  };

  const linksContainerStyle = {
    display: 'flex',
    gap: '0',
    backgroundColor: '#000',
    borderRadius: '8px',
    border: '1px solid #333',
    overflow: 'hidden'
  };

  const getLinkStyle = (isActive) => ({
    color: isActive ? '#000' : '#fff',
    backgroundColor: isActive ? '#fff' : 'transparent',
    textDecoration: 'none',
    fontSize: '15px',
    fontWeight: isActive ? '700' : '600',
    padding: '25px 30px',
    display: 'block',
    borderRight: '1px solid #333',
    position: 'relative',
    transition: 'all 0.3s ease',
    ...(isActive && {
      '::before': {
        content: '""',
        position: 'absolute',
        bottom: '0',
        left: '0',
        right: '0',
        height: '3px',
        backgroundColor: '#000'
      }
    })
  });

  return (
    <nav style={navStyle}>
      <div style={containerStyle}>
        {/* Logo */}
        <div>
          <Link to="/" style={logoStyle}>
            CareerPortal
          </Link>
        </div>

        {/* Navigation Links */}
        <div style={linksContainerStyle}>
          <Link 
            to="/" 
            style={getLinkStyle(location.pathname === '/')}
          >
            Home
          </Link>
          <Link 
            to="/student/dashboard/institutions"
            style={getLinkStyle(location.pathname.includes('/institutions'))}
          >
            Institutions
          </Link>
          <Link 
            to="/student/dashboard/courses"
            style={getLinkStyle(location.pathname.includes('/courses'))}
          >
            Courses
          </Link>
          <Link 
            to="/about" 
            style={getLinkStyle(location.pathname === '/about')}
          >
            About Us
          </Link>
          <Link 
            to="/contact" 
            style={{
              ...getLinkStyle(location.pathname === '/contact'),
              borderRight: 'none'
            }}
          >
            Contact Us
          </Link>
        </div>
      </div>
    </nav>
  );
}