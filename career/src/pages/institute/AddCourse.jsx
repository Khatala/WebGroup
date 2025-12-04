// src/pages/institute/AddCourse.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import './AddCourse.css';

export default function AddCourse({ facultyId, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    faculty_id: facultyId || '',
    name: '',
    description: '',
    fee_amount: '',
    seats_available: ''
  });
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [imageFile, setImageFile] = useState(null); // ADDED: For image file
  const [imagePreview, setImagePreview] = useState(null); // ADDED: For image preview
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }

    fetchFaculties();
    if (facultyId) {
      setFormData(prev => ({ ...prev, faculty_id: facultyId }));
    }
  }, [facultyId, navigate]);

  const fetchFaculties = async () => {
    try {
      const response = await API.get('/institutes/faculties');
      setFaculties(response.data);
    } catch (error) {
      console.error('Error fetching faculties:', error);
    }
  };

  // ADDED: Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setMessage('Please select a valid image file (JPEG, PNG, etc.)');
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setMessage('Image size should be less than 5MB');
        return;
      }

      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
      
      setMessage(''); // Clear any previous messages
    }
  };

  // ADDED: Remove selected image
  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      // Create FormData to handle file upload
      const submitData = new FormData();
      
      // Append all form fields
      submitData.append('faculty_id', formData.faculty_id);
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('fee_amount', formData.fee_amount);
      submitData.append('seats_available', formData.seats_available);
      
      // Append image file if selected
      if (imageFile) {
        submitData.append('featured_image', imageFile);
      }

      // Use FormData for the API call
      await API.post('/institutes/courses', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setMessage('Course added successfully!');
      
      // Reset form
      setFormData({
        faculty_id: facultyId || '',
        name: '',
        description: '',
        fee_amount: '',
        seats_available: ''
      });
      setImageFile(null);
      setImagePreview(null);
      
      if (onSuccess) onSuccess();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to add course');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1>Add Course</h1>
        <button onClick={onCancel} className="back-button">Back to Dashboard</button>
      </div>
      
      <form onSubmit={handleSubmit} className="form">
        {/* ADDED: Course Image Upload Section */}
        <div className="form-group">
          <label>Course Image</label>
          <div className="image-upload-container">
            {imagePreview ? (
              <div className="image-preview">
                <img src={imagePreview} alt="Course preview" className="preview-image" />
                <button type="button" onClick={removeImage} className="remove-image-btn">
                  Remove Image
                </button>
              </div>
            ) : (
              <div className="image-upload-area">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="image-upload-input"
                  id="course-image"
                />
                <label htmlFor="course-image" className="image-upload-label">
                  <i className="fas fa-cloud-upload-alt"></i>
                  <span>Click to upload course image</span>
                  <small>JPEG, PNG (Max 5MB)</small>
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label>Faculty</label>
          <select 
            value={formData.faculty_id}
            onChange={(e) => setFormData({...formData, faculty_id: e.target.value})}
            required
          >
            <option value="">Select Faculty</option>
            {faculties.map(faculty => (
              <option key={faculty.id} value={faculty.id}>
                {faculty.name}
              </option>
            ))}
          </select>
          {facultyId && (
            <p className="info-text">Faculty pre-selected from previous action</p>
          )}
        </div>
        
        <div className="form-group">
          <label>Course Name</label>
          <input 
            type="text" 
            placeholder="Enter course name"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            required 
          />
        </div>
        
        <div className="form-group">
          <label>Description</label>
          <textarea 
            placeholder="Enter course description"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            rows="4"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Fee Amount (M)</label>
            <input 
              type="number" 
              placeholder="Enter fee amount"
              value={formData.fee_amount}
              onChange={(e) => setFormData({...formData, fee_amount: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Seats Available</label>
            <input 
              type="number" 
              placeholder="Enter seats available"
              value={formData.seats_available}
              onChange={(e) => setFormData({...formData, seats_available: e.target.value})}
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="cancel-button">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="submit-button">
            {loading ? 'Adding...' : 'Add Course'}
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