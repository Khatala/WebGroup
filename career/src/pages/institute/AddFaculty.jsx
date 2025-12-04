// src/pages/institute/AddFaculty.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import './AddFaculty.css';

export default function AddFaculty({ onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // ADDED: Protection check
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      await API.post('/institutes/faculties', formData);
      setMessage('Faculty added successfully!');
      setFormData({ name: '', description: '' });
      if (onSuccess) onSuccess();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to add faculty');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1>Add Faculty</h1>
        <button onClick={onCancel} className="back-button">Back to Dashboard</button>
      </div>
      
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label>Faculty Name</label>
          <input 
            type="text" 
            placeholder="Enter faculty name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            required 
          />
        </div>
        
        <div className="form-group">
          <label>Description</label>
          <textarea 
            placeholder="Enter faculty description"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            rows="4"
          />
        </div>
        
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="cancel-button">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="submit-button">
            {loading ? 'Adding...' : 'Add Faculty'}
          </button>
        </div>
      </form>

      {message && (
        <div className={`message ${message.includes('successfully') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  );
}