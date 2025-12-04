// src/pages/Login.jsx
import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Get redirect URL from query parameters, default to student dashboard
  const redirectUrl = searchParams.get('redirect') || '/student/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await API.post('/auth/login', formData);
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      // Use navigate instead of window.location.href for better React routing
      if (response.data.user.role === 'student') {
        navigate(redirectUrl); // Use the redirect URL for students
      } else if (response.data.user.role === 'institute') {
        navigate('/institute/dashboard');
      } else if (response.data.user.role === 'admin') {
        navigate('/admin/dashboard');
      }
      
    } catch (error) {
      setMessage(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      
      <div style={{ 
        flex: '1', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '20px',
        backgroundColor: '#f8f8f8'
      }}>
        <div style={{
          backgroundColor: '#fff',
          padding: '40px',
          borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          width: '100%',
          maxWidth: '400px'
        }}>
          <h1 style={{ 
            textAlign: 'center', 
            marginBottom: '30px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#000'
          }}>
            Login
          </h1>
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <input 
                type="email" 
                placeholder="Email address"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            
            <div>
              <input 
                type="password" 
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              style={{
                padding: '12px',
                backgroundColor: loading ? '#666' : '#000',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s ease'
              }}
              onMouseEnter={(e) => {
                if (!loading) e.target.style.backgroundColor = '#333';
              }}
              onMouseLeave={(e) => {
                if (!loading) e.target.style.backgroundColor = '#000';
              }}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          {message && (
            <div style={{
              marginTop: '20px',
              padding: '12px',
              backgroundColor: message.includes('successfully') ? '#f0f0f0' : '#f0f0f0',
              border: `2px solid ${message.includes('successfully') ? '#000' : '#000'}`,
              borderRadius: '4px',
              color: '#000',
              textAlign: 'center',
              fontSize: '14px'
            }}>
              {message}
            </div>
          )}
          
          <div style={{ 
            marginTop: '30px', 
            textAlign: 'center',
            borderTop: '1px solid #eee',
            paddingTop: '20px'
          }}>
            <p style={{ margin: '0', color: '#666' }}>
              Don't have an account?{' '}
              <a 
                href="/register" 
                style={{ 
                  color: '#000', 
                  fontWeight: 'bold',
                  textDecoration: 'none'
                }}
                onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
              >
                Create new account
              </a>
            </p>
          </div>

          {/* Show redirect info if applicable */}
          {redirectUrl && redirectUrl !== '/student/dashboard' && (
            <div style={{
              marginTop: '15px',
              padding: '10px',
              backgroundColor: '#f0f0f0',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '12px',
              color: '#666',
              textAlign: 'center'
            }}>
              After login, you'll be redirected to complete your application
            </div>
          )}
        </div>
      </div>
      
      <Footer />
    </div>
  );
}