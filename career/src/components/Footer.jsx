// src/components/Footer.jsx
export default function Footer() {
  return (
    <footer style={{
      backgroundColor: '#000',
      color: '#fff',
      padding: '40px 0',
      marginTop: '50px',
      borderTop: '2px solid #000'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 20px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '40px'
      }}>
        {/* Company Info */}
        <div>
          <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', fontWeight: 'bold' }}>CareerPortal</h3>
          <p style={{ margin: '0', fontSize: '14px', color: '#ccc', lineHeight: '1.5' }}>
            Connecting students with the best educational institutions and courses for their future careers.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', fontWeight: 'bold' }}>Quick Links</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <a href="/" style={{ color: '#ccc', textDecoration: 'none', fontSize: '14px' }}>Home</a>
            <a href="/institutions" style={{ color: '#ccc', textDecoration: 'none', fontSize: '14px' }}>Institutions</a>
            <a href="/courses" style={{ color: '#ccc', textDecoration: 'none', fontSize: '14px' }}>Courses</a>
            <a href="/about" style={{ color: '#ccc', textDecoration: 'none', fontSize: '14px' }}>About Us</a>
            <a href="/contact" style={{ color: '#ccc', textDecoration: 'none', fontSize: '14px' }}>Contact</a>
          </div>
        </div>

        {/* Contact Info */}
        <div>
          <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', fontWeight: 'bold' }}>Contact Info</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: '0', fontSize: '14px', color: '#ccc' }}>Email: info@careerportal.com</p>
            <p style={{ margin: '0', fontSize: '14px', color: '#ccc' }}>Phone: +266 1234 5678</p>
            <p style={{ margin: '0', fontSize: '14px', color: '#ccc' }}>Address: Maseru, Lesotho</p>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div style={{
        borderTop: '1px solid #333',
        marginTop: '40px',
        paddingTop: '20px',
        textAlign: 'center'
      }}>
        <p style={{ margin: '0', fontSize: '14px', color: '#ccc' }}>
          © 2024 CareerPortal. All rights reserved.
        </p>
      </div>
    </footer>
  );
}