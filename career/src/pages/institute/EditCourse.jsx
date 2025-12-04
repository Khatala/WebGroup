// src/pages/institute/EditCourse.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import './EditCourse.css';

export default function EditCourse({ courseId, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    fee_amount: '',
    seats_available: '',
    study_mode: 'full_time',
    application_deadline: '',
    is_active: true
  });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }

    if (courseId) {
      fetchCourse();
    }
  }, [courseId, navigate]);

  const fetchCourse = async () => {
    try {
      setInitialLoading(true);
      const response = await API.get(`/courses/${courseId}`);
      const course = response.data;
      
      console.log('Fetched course data:', course); // Debug log
      
      // Set form data with existing course information
      setFormData({
        name: course.name || '',
        description: course.description || '',
        fee_amount: course.fee_amount || '',
        seats_available: course.seats_available || '',
        study_mode: course.study_mode || 'full_time',
        application_deadline: course.application_deadline ? course.application_deadline.split('T')[0] : '',
        is_active: course.is_active !== undefined ? course.is_active : true
      });

      // Set current image for preview
      if (course.featured_image) {
        const imageUrl = `http://localhost:5000${course.featured_image}`;
        setImagePreview(imageUrl);
        setCurrentImage(imageUrl);
        console.log('Course image URL:', imageUrl); // Debug log
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      setMessage('Failed to load course data');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setMessage('Please select a valid image file (JPEG, PNG, etc.)');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setMessage('Image size should be less than 5MB');
        return;
      }

      setImageFile(file);
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
      
      setMessage('');
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(currentImage); // Revert to original image
  };

  const removeCurrentImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setCurrentImage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const submitData = new FormData();
      
      // Add all form fields
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('fee_amount', formData.fee_amount);
      submitData.append('seats_available', formData.seats_available);
      submitData.append('study_mode', formData.study_mode);
      submitData.append('application_deadline', formData.application_deadline);
      submitData.append('is_active', formData.is_active);
      
      // Only append image if a new one was selected
      if (imageFile) {
        submitData.append('featured_image', imageFile);
      } else if (!imagePreview && currentImage) {
        // If image was removed, we need to handle this on the backend
        submitData.append('remove_image', 'true');
      }
      
      console.log('Submitting form data:', Object.fromEntries(submitData)); // Debug log

      await API.put(`/courses/${courseId}`, submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setMessage('Course updated successfully!');
      setTimeout(() => {
        if (onSuccess) onSuccess();
      }, 1500);
    } catch (error) {
      console.error('Error updating course:', error);
      setMessage(error.response?.data?.message || 'Failed to update course');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="screen-container">
        <div className="loading">Loading course data...</div>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1>Edit Course: {formData.name}</h1>
        <button onClick={onCancel} className="back-button">Back to Courses</button>
      </div>
      
      <form onSubmit={handleSubmit} className="form">
        <div className="form-group">
          <label>Course Image</label>
          <div className="image-upload-container">
            {imagePreview ? (
              <div className="image-preview">
                <img src={imagePreview} alt="Course preview" className="preview-image" />
                <button 
                  type="button" 
                  onClick={imageFile ? removeImage : removeCurrentImage} 
                  className="remove-image-btn"
                >
                  Remove Image
                </button>
                {currentImage && !imageFile && (
                  <div className="current-image-note">
                    <small>Current course image</small>
                  </div>
                )}
                {imageFile && (
                  <div className="new-image-note">
                    <small>New image selected</small>
                  </div>
                )}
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
                  {currentImage && (
                    <small className="current-image-info">Current image will be replaced</small>
                  )}
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label>Course Name *</label>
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
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label>Seats Available</label>
            <input 
              type="number" 
              placeholder="Enter seats available"
              value={formData.seats_available}
              onChange={(e) => setFormData({...formData, seats_available: e.target.value})}
              min="0"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Study Mode</label>
            <select 
              value={formData.study_mode}
              onChange={(e) => setFormData({...formData, study_mode: e.target.value})}
            >
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div className="form-group">
            <label>Application Deadline</label>
            <input 
              type="date" 
              value={formData.application_deadline}
              onChange={(e) => setFormData({...formData, application_deadline: e.target.value})}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>

        <div className="form-group checkbox-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData({...formData, is_active: e.target.checked})}
            />
            <span>Active Course</span>
          </label>
          <small className="checkbox-help">
            {formData.is_active ? 'Course is visible to students' : 'Course is hidden from students'}
          </small>
        </div>
        
        <div className="form-actions">
          <button type="button" onClick={onCancel} className="cancel-button">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="submit-button">
            {loading ? 'Updating...' : 'Update Course'}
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