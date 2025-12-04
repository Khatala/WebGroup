// src/pages/VerifyEmail.jsx
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../api';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setMessage('No verification token found in URL');
      setLoading(false);
      return;
    }

    verifyEmail(token);
  }, [searchParams]);

  const verifyEmail = async (token) => {
    try {
      const response = await API.post('/auth/verify-email', { token });
      setMessage(response.data.message);
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
      
    } catch (error) {
      setMessage(error.response?.data?.message || 'Email verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Email Verification</h1>
      
      {loading ? (
        <p>Verifying your email...</p>
      ) : (
        <div>
          <p>{message}</p>
          {message.includes('successfully') && (
            <p>Redirecting to login page...</p>
          )}
          <a href="/login">Go to Login</a>
        </div>
      )}
    </div>
  );
}