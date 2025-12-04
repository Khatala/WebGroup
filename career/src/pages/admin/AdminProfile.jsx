// src/pages/admin/AdminProfile.jsx
import { useState, useEffect } from 'react';
import API from '../../api';
import { FaUser, FaEnvelope, FaShield } from 'react-icons/fa';

export default function AdminProfile({ onBack }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await API.get('/auth/profile');
      setUser(response.data.user);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  if (!user) {
    return (
      <div>
        <div className="screen-header">
          <button onClick={onBack} className="back-button">
            ← Back to Dashboard
          </button>
          <h1>Admin Profile</h1>
        </div>
        <div className="loading-state">
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="screen-header">
        <button onClick={onBack} className="back-button">
          ← Back to Dashboard
        </button>
        <h1>Admin Profile</h1>
      </div>

      <div className="profile-container">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">
              <FaUser />
            </div>
            <div className="profile-info">
              <h2>Administrator</h2>
              <p>System Administrator</p>
            </div>
          </div>

          <div className="profile-details">
            <div className="detail-section">
              <h3>Account Information</h3>
              <div className="detail-grid">
                <div className="detail-item">
                  <FaEnvelope className="detail-icon" />
                  <div className="detail-content">
                    <label>Email Address</label>
                    <span>{user.email}</span>
                  </div>
                </div>
                
                <div className="detail-item">
                  <FaShield className="detail-icon" />
                  <div className="detail-content">
                    <label>Role</label>
                    <span className="role-admin">Administrator</span>
                  </div>
                </div>
                
                <div className="detail-item">
                  <div className="detail-content">
                    <label>Account Status</label>
                    <span className="status-verified">Verified</span>
                  </div>
                </div>
                
                <div className="detail-item">
                  <div className="detail-content">
                    <label>Member Since</label>
                    <span>{new Date(user.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h3>System Access</h3>
              <div className="access-list">
                <div className="access-item">
                  <span className="access-badge full">Full Access</span>
                  <span>Complete system administration privileges</span>
                </div>
                <div className="access-item">
                  <span className="access-badge manage">Manage</span>
                  <span>Institution approval and management</span>
                </div>
                <div className="access-item">
                  <span className="access-badge view">View</span>
                  <span>All user data and applications</span>
                </div>
                <div className="access-item">
                  <span className="access-badge system">System</span>
                  <span>Platform configuration and settings</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-actions">
          <h3>Quick Actions</h3>
          <div className="action-buttons">
            <button className="btn-primary" onClick={() => window.location.reload()}>
              Refresh Data
            </button>
            <button className="btn-secondary" onClick={fetchUserProfile}>
              Reload Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}