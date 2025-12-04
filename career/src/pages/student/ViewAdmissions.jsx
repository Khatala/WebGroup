// src/pages/student/ViewAdmissions.jsx
import { useState, useEffect } from 'react';
import API from '../../api';

export default function ViewAdmissions() {
  const [admissions, setAdmissions] = useState([]);

  useEffect(() => {
    fetchAdmissions();
  }, []);

  const fetchAdmissions = async () => {
    try {
      const response = await API.get('/students/admissions');
      setAdmissions(response.data);
    } catch (error) {
      console.error('Error fetching admissions:', error);
    }
  };

  return (
    <div>
      <h1>Your Admissions</h1>
      
      {admissions.length === 0 ? (
        <p>No admission decisions yet.</p>
      ) : (
        admissions.map(admission => (
          <div key={admission.id}>
            <h3>{admission.course_name}</h3>
            <p>Institute: {admission.institute_name}</p>
            <p>Decision: {admission.decision}</p>
            <p>Date: {new Date(admission.decision_date).toLocaleDateString()}</p>
          </div>
        ))
      )}
      
      <a href="/student/dashboard">Back to Dashboard</a>
    </div>
  );
}