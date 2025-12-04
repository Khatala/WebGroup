// src/pages/Register.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    first_name: '',
    last_name: '',
    institute_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [adminExists, setAdminExists] = useState(false); // Changed to false initially
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  // Check if admin exists on component mount
  useEffect(() => {
    checkAdminExists();
  }, []);

  const checkAdminExists = async () => {
    try {
      // Instead of checking admin stats (which requires auth),
      // check if there are any admin users in the database
      const response = await API.get('/auth/check-admin');
      setAdminExists(response.data.adminExists);
    } catch (error) {
      console.error('Error checking admin status:', error);
      // If the endpoint doesn't exist, assume no admin yet
      // This allows the admin registration option to show
      setAdminExists(false);
    } finally {
      setCheckingAdmin(false);
    }
  };

  const validatePassword = (password) => {
    if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])/.test(password)) {
      return 'Password must contain both uppercase and lowercase letters';
    }
    if (!/(?=.*\d)/.test(password)) {
      return 'Password must contain at least one number';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setPasswordError('');

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setPasswordError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Validate password strength
    const passwordValidationError = validatePassword(formData.password);
    if (passwordValidationError) {
      setPasswordError(passwordValidationError);
      setLoading(false);
      return;
    }

    try {
      // Remove confirmPassword before sending to API
      const { confirmPassword, ...submitData } = formData;
      
      await API.post('/auth/register', submitData);
      setMessage('Registration successful! Please check your email for verification instructions.');
      
      // If admin was just created, update the state
      if (formData.role === 'admin') {
        setAdminExists(true);
      }
      
      // Clear form on success
      setFormData({
        email: '',
        password: '',
        confirmPassword: '',
        role: 'student',
        first_name: '',
        last_name: '',
        institute_name: ''
      });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear password error when user starts typing
    if (name === 'password' || name === 'confirmPassword') {
      setPasswordError('');
    }
  };

  // Add this new endpoint to your backend API
  // In your server.js file, add this route:
  /*
  app.get('/api/auth/check-admin', async (req, res) => {
    try {
      const [users] = await db.execute(
        'SELECT COUNT(*) as adminCount FROM users WHERE role = "admin"'
      );
      const adminExists = users[0].adminCount > 0;
      res.json({ adminExists });
    } catch (error) {
      console.error('Check admin error:', error);
      res.status(500).json({ message: 'Server error checking admin status' });
    }
  });
  */

  if (checkingAdmin) {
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
            textAlign: 'center'
          }}>
            <p>Loading registration form...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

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
          maxWidth: '500px'
        }}>
          <h1 style={{ 
            textAlign: 'center', 
            marginBottom: '30px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#000'
          }}>
            Create Account
          </h1>
          
          {/* Admin Registration Notice */}
          {!adminExists && (
            <div style={{
              padding: '15px',
              backgroundColor: '#fff3cd',
              border: '1px solid #ffeaa7',
              borderRadius: '4px',
              marginBottom: '20px',
              fontSize: '14px',
              color: '#856404'
            }}>
              <strong>First-time Setup:</strong> No admin account found. Please create an admin account to get started.
            </div>
          )}
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Email */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: 'bold',
                fontSize: '14px',
                color: '#333'
              }}>
                Email Address *
              </label>
              <input 
                type="email" 
                name="email"
                placeholder="Enter your email address"
                value={formData.email}
                onChange={handleInputChange}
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

            {/* Role Selection */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: 'bold',
                fontSize: '14px',
                color: '#333'
              }}>
                I am a *
              </label>
              <select 
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                  backgroundColor: '#fff',
                  cursor: 'pointer'
                }}
              >
                <option value="student">Student</option>
                <option value="institute">Educational Institute</option>
                {/* Show admin option only if no admin exists */}
                {!adminExists && (
                  <option value="admin">Administrator</option>
                )}
              </select>
              
              {/* Admin role description */}
              {!adminExists && formData.role === 'admin' && (
                <div style={{
                  marginTop: '8px',
                  padding: '10px',
                  backgroundColor: '#e8f4fd',
                  border: '1px solid #b6d7e8',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: '#0c5460'
                }}>
                  <strong>Admin Account:</strong> This will be the main administrator account for the platform.
                </div>
              )}
            </div>

            {/* Student Fields */}
            {formData.role === 'student' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '5px', 
                    fontWeight: 'bold',
                    fontSize: '14px',
                    color: '#333'
                  }}>
                    First Name *
                  </label>
                  <input 
                    type="text" 
                    name="first_name"
                    placeholder="First name"
                    value={formData.first_name}
                    onChange={handleInputChange}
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
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '5px', 
                    fontWeight: 'bold',
                    fontSize: '14px',
                    color: '#333'
                  }}>
                    Last Name *
                  </label>
                  <input 
                    type="text" 
                    name="last_name"
                    placeholder="Last name"
                    value={formData.last_name}
                    onChange={handleInputChange}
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
              </div>
            )}

            {/* Institute Field */}
            {formData.role === 'institute' && (
              <div>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '5px', 
                  fontWeight: 'bold',
                  fontSize: '14px',
                  color: '#333'
                }}>
                  Institute Name *
                </label>
                <input 
                  type="text" 
                  name="institute_name"
                  placeholder="Enter your institute name"
                  value={formData.institute_name}
                  onChange={handleInputChange}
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
            )}

            {/* Admin doesn't need additional fields */}
            {formData.role === 'admin' && (
              <div style={{
                padding: '15px',
                backgroundColor: '#f8f9fa',
                borderRadius: '4px',
                fontSize: '14px',
                color: '#666',
                textAlign: 'center'
              }}>
                Administrator account - no additional information required.
              </div>
            )}

            {/* Password */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: 'bold',
                fontSize: '14px',
                color: '#333'
              }}>
                Password *
              </label>
              <input 
                type="password" 
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  border: passwordError ? '1px solid #dc3545' : '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Confirm Password */}
            <div>
              <label style={{ 
                display: 'block', 
                marginBottom: '5px', 
                fontWeight: 'bold',
                fontSize: '14px',
                color: '#333'
              }}>
                Confirm Password *
              </label>
              <input 
                type="password" 
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '12px',
                  border: passwordError ? '1px solid #dc3545' : '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Password Requirements */}
            <div style={{ 
              padding: '15px', 
              backgroundColor: '#f8f8f8', 
              borderRadius: '4px',
              fontSize: '12px',
              color: '#666'
            }}>
              <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>Password must contain:</p>
              <ul style={{ margin: '0', paddingLeft: '20px' }}>
                <li style={{ color: formData.password.length >= 6 ? '#000' : '#666' }}>
                  At least 6 characters
                </li>
                <li style={{ color: /(?=.*[a-z])(?=.*[A-Z])/.test(formData.password) ? '#000' : '#666' }}>
                  Uppercase and lowercase letters
                </li>
                <li style={{ color: /(?=.*\d)/.test(formData.password) ? '#000' : '#666' }}>
                  At least one number
                </li>
              </ul>
            </div>

            {/* Password Error */}
            {passwordError && (
              <div style={{
                padding: '12px',
                backgroundColor: '#f0f0f0',
                border: '2px solid #000',
                borderRadius: '4px',
                color: '#000',
                fontSize: '14px',
                textAlign: 'center'
              }}>
                {passwordError}
              </div>
            )}
            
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
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
          
          {message && (
            <div style={{
              marginTop: '20px',
              padding: '12px',
              backgroundColor: message.includes('successful') ? '#f0f0f0' : '#f0f0f0',
              border: `2px solid ${message.includes('successful') ? '#000' : '#000'}`,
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
              Already have an account?{' '}
              <Link 
                to="/login" 
                style={{ 
                  color: '#000', 
                  fontWeight: 'bold',
                  textDecoration: 'none'
                }}
                onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
              >
                Login here
              </Link>
            </p>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}