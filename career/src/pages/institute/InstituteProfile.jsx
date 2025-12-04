// src/pages/institute/InstituteProfile.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api';
import './InstituteProfile.css';

export default function InstituteProfile({ onBack }) {
  const [institute, setInstitute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    city: '',
    phone: '',
    email: '',
    website: '',
    established_year: '',
    institution_type: ''
  });

  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token || user.role !== 'institute') {
      navigate('/login');
      return;
    }

    fetchInstituteProfile();
  }, [navigate]);

  const fetchInstituteProfile = async () => {
    try {
      setLoading(true);
      // REMOVE /api prefix since baseURL already includes it
      const response = await API.get('/institutes/my-institute');
      const instituteData = response.data;
      
      setInstitute(instituteData);
      setFormData({
        name: instituteData.name || '',
        description: instituteData.description || '',
        address: instituteData.address || '',
        city: instituteData.city || '',
        phone: instituteData.phone || '',
        email: instituteData.email || '',
        website: instituteData.website || '',
        established_year: instituteData.established_year || '',
        institution_type: instituteData.institution_type || ''
      });

      if (instituteData.logo_url) {
        // Fix logo URL - ensure it has the full path
        const logoUrl = instituteData.logo_url.startsWith('http') 
          ? instituteData.logo_url 
          : `http://localhost:5000${instituteData.logo_url}`;
        setLogoPreview(logoUrl);
      }
    } catch (error) {
      console.error('Error fetching institute profile:', error);
      setMessage('Failed to load profile');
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
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setMessage('Please select an image file (JPG, PNG, GIF)');
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setMessage('Image size should be less than 5MB');
        return;
      }

      setLogoFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target.result);
      };
      reader.readAsDataURL(file);
      setMessage(''); // Clear any previous messages
    }
  };

  const uploadLogo = async () => {
    if (!logoFile) return null;

    try {
      const formData = new FormData();
      formData.append('logo', logoFile);

      // REMOVE /api prefix since baseURL already includes it
      const response = await API.post('/upload/logo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      return response.data.logo_url;
    } catch (error) {
      console.error('Error uploading logo:', error);
      throw new Error('Failed to upload logo: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      let logoUrl = institute?.logo_url;

      // Upload new logo if selected
      if (logoFile) {
        console.log('🔄 Uploading logo...');
        logoUrl = await uploadLogo();
        console.log('✅ Logo uploaded:', logoUrl);
      }

      // Update institute profile
      const updateData = {
        ...formData,
        logo_url: logoUrl
      };

      console.log('🔄 Sending profile update:', updateData);

      // REMOVE /api prefix since baseURL already includes it
      const response = await API.put('/institutes/profile', updateData);
      console.log('✅ Profile update response:', response);
      
      setMessage('Profile updated successfully!');
      fetchInstituteProfile(); // Refresh data
      setLogoFile(null); // Reset file selection
      
    } catch (error) {
      console.error('❌ Error updating profile:', error);
      console.error('❌ Error response:', error.response);
      setMessage(error.response?.data?.message || 'Failed to update profile. Check console for details.');
    } finally {
      setSaving(false);
    }
  };

  const removeLogo = async () => {
    try {
      // REMOVE /api prefix since baseURL already includes it
      await API.delete('/institutes/logo');
      setLogoPreview('');
      setLogoFile(null);
      setMessage('Logo removed successfully');
      fetchInstituteProfile(); // Refresh data
    } catch (error) {
      console.error('Error removing logo:', error);
      setMessage('Failed to remove logo');
    }
  };

  if (loading) {
    return (
      <div className="screen-container">
        <div className="loading">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1>Institute Profile</h1>
        <button onClick={onBack} className="back-button">
          Back to Dashboard
        </button>
      </div>

      <form onSubmit={handleSubmit} className="profile-form">
        {/* Logo Section */}
        <div className="form-section">
          <h3>Institute Logo</h3>
          <div className="logo-section">
            <div className="logo-preview">
              {logoPreview ? (
                <img 
                  src={logoPreview} 
                  alt="Institute logo" 
                  className="logo-image"
                  onError={(e) => {
                    console.error('Logo image failed to load:', logoPreview);
                    // If image fails to load, show placeholder
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                <div className="logo-placeholder">
                  No Logo
                </div>
              )}
            </div>
            
            <div className="logo-actions">
              <div className="file-input-group">
                <label htmlFor="logo-upload" className="file-label">
                  Choose Logo
                </label>
                <input
                  id="logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="file-input"
                />
                <p className="file-hint">JPG, PNG or GIF (Max 5MB)</p>
              </div>
              
              {logoPreview && (
                <button 
                  type="button" 
                  onClick={removeLogo}
                  className="remove-logo-button"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-group">
            <label>Institute Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows="4"
              placeholder="Describe your institute..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Institution Type</label>
              <select
                name="institution_type"
                value={formData.institution_type}
                onChange={handleInputChange}
              >
                <option value="">Select Type</option>
                <option value="university">University</option>
                <option value="college">College</option>
                <option value="polytechnic">Polytechnic</option>
                <option value="vocational">Vocational</option>
              </select>
            </div>

            <div className="form-group">
              <label>Established Year</label>
              <input
                type="number"
                name="established_year"
                value={formData.established_year}
                onChange={handleInputChange}
                min="1900"
                max={new Date().getFullYear()}
                placeholder="e.g., 1990"
              />
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="form-section">
          <h3>Contact Information</h3>
          
          <div className="form-group">
            <label>Address</label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              rows="3"
              placeholder="Full address..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>City</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="City"
              />
            </div>

            <div className="form-group">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Phone number"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Contact email"
              />
            </div>

            <div className="form-group">
              <label>Website</label>
              <input
                type="url"
                name="website"
                value={formData.website}
                onChange={handleInputChange}
                placeholder="https://example.com"
              />
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          <button 
            type="button" 
            onClick={onBack}
            className="cancel-button"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            disabled={saving}
            className="submit-button"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {message && (
          <div className={`message ${message.includes('successfully') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}
      </form>
    </div>
  );
}