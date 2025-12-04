// src/pages/student/ApplyCourse.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../api';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function ApplyCourse() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [gradeError, setGradeError] = useState('');
  const [hasExistingApplication, setHasExistingApplication] = useState(false);
  
  // State for uploaded files
  const [uploadedFiles, setUploadedFiles] = useState({
    transcript: null,
    id_copy: null,
    birth_certificate: null
  });

  const [formData, setFormData] = useState({
    // Personal Information
    first_name: '',
    last_name: '',
    national_id: '',
    date_of_birth: '',
    phone: '',
    address: '',
    city: '',
    
    // Educational Background
    high_school_name: '',
    graduation_year: '',
    
    // Documents (will be populated with file metadata)
    documents: {
      transcript: null,
      id_copy: null,
      birth_certificate: null
    },
    
    // Subjects and Grades
    subjects: []
  });

  // Grade hierarchy for comparison (higher index = better grade)
  const gradeHierarchy = [
    'F', 'E', 'D', 'C', 'B', 'A', 'Pass', 'Merit', 'Distinction'
  ];

  useEffect(() => {
    console.log('Course ID from URL:', courseId);
    fetchCourseDetails();
    checkExistingApplication();
  }, [courseId]);

  // Check if student has already applied for this course
  const checkExistingApplication = async () => {
    try {
      const response = await API.get('/students/applications');
      const existingApp = response.data.find(
        app => parseInt(app.course_id) === parseInt(courseId)
      );
      
      if (existingApp) {
        setMessage(`⚠️ You have already applied for this course on ${new Date(existingApp.application_date).toLocaleDateString()}. Your application status is: ${existingApp.status}`);
        setHasExistingApplication(true);
      }
    } catch (error) {
      console.error('Error checking existing application:', error);
    }
  };

  const fetchCourseDetails = async () => {
    try {
      console.log('Fetching course details for ID:', courseId);
      const response = await API.get(`/courses/${courseId}`);
      console.log('Course API response:', response);
      const courseData = response.data;
      setCourse(courseData);
      
      // Parse requirements from the course data
      let requirements = [];
      try {
        if (courseData.requirements) {
          if (typeof courseData.requirements === 'string') {
            requirements = JSON.parse(courseData.requirements);
          } else {
            requirements = courseData.requirements;
          }
        }
      } catch (error) {
        console.error('Error parsing requirements:', error);
      }
      
      console.log('Parsed requirements:', requirements);
      
      // Get required subjects from requirements
      const requiredSubjects = requirements.filter(
        req => req.type === 'subject' && req.required !== false
      );
      
      console.log('Required subjects found:', requiredSubjects);
      
      if (requiredSubjects.length > 0) {
        // Auto-populate subjects with required subjects
        const initialSubjects = requiredSubjects.map(req => {
          let subjectName = '';
          let requiredGrade = '';
          
          if (req.subject) {
            subjectName = req.subject;
            requiredGrade = req.grade || '';
          } else if (req.text) {
            // Extract from text format: "English: Minimum grade C"
            const parts = req.text.split(':');
            if (parts.length > 0) {
              subjectName = parts[0].trim();
              if (parts[1]) {
                const gradeMatch = parts[1].match(/Minimum grade\s+([A-F]|Pass|Merit|Distinction)/i);
                if (gradeMatch) {
                  requiredGrade = gradeMatch[1];
                }
              }
            }
          }
          
          return {
            subject_name: subjectName,
            grade: '', // Leave grade empty for student to fill
            score: '', // Leave score empty for student to fill
            required: true,
            required_grade: requiredGrade
          };
        });
        
        console.log('Initial subjects to set:', initialSubjects);
        
        setFormData(prev => ({
          ...prev,
          subjects: initialSubjects
        }));
      } else {
        // If no required subjects, start with one empty subject
        setFormData(prev => ({
          ...prev,
          subjects: [{ subject_name: '', grade: '', score: '' }]
        }));
      }
      
    } catch (error) {
      console.error('Error fetching course:', error);
      console.error('Error details:', error.response);
      setMessage('Error loading course details: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubjectChange = (index, field, value) => {
    const updatedSubjects = [...formData.subjects];
    
    // If trying to change a required subject name, don't allow it
    if (field === 'subject_name' && updatedSubjects[index].required) {
      setMessage('Cannot change required subject name');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    
    updatedSubjects[index][field] = value;
    setFormData(prev => ({
      ...prev,
      subjects: updatedSubjects
    }));
    
    // Validate grade if it's a grade field change
    if (field === 'grade') {
      validateGrade(index, value);
    }
  };

  const validateGrade = (index, grade) => {
    const subject = formData.subjects[index];
    
    if (subject.required && subject.required_grade && grade) {
      const studentGradeIndex = gradeHierarchy.indexOf(grade);
      const requiredGradeIndex = gradeHierarchy.indexOf(subject.required_grade);
      
      if (studentGradeIndex === -1) {
        setGradeError(`Invalid grade entered for ${subject.subject_name}. Valid grades: ${gradeHierarchy.join(', ')}`);
      } else if (studentGradeIndex < requiredGradeIndex) {
        setGradeError(`${subject.subject_name}: Your grade (${grade}) is below the minimum required (${subject.required_grade})`);
      } else {
        setGradeError('');
      }
    }
  };

  const addSubject = () => {
    // Count non-required subjects (students can add additional subjects)
    const nonRequiredSubjects = formData.subjects.filter(subject => !subject.required);
    
    if (nonRequiredSubjects.length < 3) { // Allow up to 3 additional subjects
      setFormData(prev => ({
        ...prev,
        subjects: [...prev.subjects, { subject_name: '', grade: '', score: '', required: false }]
      }));
    } else {
      setMessage('Maximum 3 additional subjects allowed');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeSubject = (index) => {
    // Don't allow removal of required subjects
    if (formData.subjects[index].required) {
      setMessage('Cannot remove required subjects');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    
    if (formData.subjects.length > 1) {
      const updatedSubjects = formData.subjects.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        subjects: updatedSubjects
      }));
    } else {
      setMessage('At least one subject is required');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleFileUpload = async (documentType, file) => {
    if (!file) return;
    
    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setMessage(`File ${file.name} is too large. Maximum size is 5MB.`);
      return;
    }
    
    // Check file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setMessage(`File ${file.name} must be PDF, JPG, JPEG, or PNG format.`);
      return;
    }
    
    setUploadedFiles(prev => ({
      ...prev,
      [documentType]: {
        file: file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        name: file.name,
        size: file.size,
        type: file.type
      }
    }));
    
    // Update form data with file info
    setFormData(prev => ({
      ...prev,
      documents: {
        ...prev.documents,
        [documentType]: {
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: file.lastModified
        }
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Prevent submission if already applied
    if (hasExistingApplication) {
      setMessage('You have already applied for this course. Please check your applications.');
      return;
    }
    
    setLoading(true);
    setMessage('');
    setGradeError('');

    try {
      // Validate that all required subjects have grades
      const validationErrors = validateRequirements();
      if (validationErrors.length > 0) {
        setMessage(`Please fill in all required fields: ${validationErrors.join(', ')}`);
        setLoading(false);
        return;
      }

      // Check if all grades meet minimum requirements
      const gradeErrors = [];
      formData.subjects.forEach((subject, index) => {
        if (subject.required && subject.required_grade && subject.grade) {
          const studentGradeIndex = gradeHierarchy.indexOf(subject.grade);
          const requiredGradeIndex = gradeHierarchy.indexOf(subject.required_grade);
          
          if (studentGradeIndex === -1) {
            gradeErrors.push(`${subject.subject_name}: Invalid grade entered. Valid grades: ${gradeHierarchy.join(', ')}`);
          } else if (studentGradeIndex < requiredGradeIndex) {
            gradeErrors.push(`${subject.subject_name}: Your grade (${subject.grade}) is below the minimum required (${subject.required_grade})`);
          }
        }
      });

      if (gradeErrors.length > 0) {
        setGradeError(gradeErrors.join(' | '));
        setMessage('Your grades do not meet the minimum requirements for this course.');
        setLoading(false);
        return;
      }

      // Step 1: Update student profile
      await API.put('/students/profile', {
        first_name: formData.first_name,
        last_name: formData.last_name,
        national_id: formData.national_id,
        date_of_birth: formData.date_of_birth,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        high_school_name: formData.high_school_name,
        graduation_year: formData.graduation_year
      });

      // Step 2: Submit application (without files initially)
      const subjectsToSend = formData.subjects.map(({ required_grade, required, ...rest }) => rest);
      
      const applicationData = {
        course_id: courseId,
        documents: {}, // Start with empty, will be populated after file uploads
        subjects: subjectsToSend
      };

      const applicationResponse = await API.post('/applications', applicationData);
      const applicationId = applicationResponse.data.application_id;

      // Step 3: Upload documents if files were selected
      const documentUploads = [];
      
      for (const [documentType, fileData] of Object.entries(uploadedFiles)) {
        if (fileData && fileData.file) {
          const formData = new FormData();
          formData.append('file', fileData.file);
          
          try {
            documentUploads.push(
              API.post(`/upload/application-document/${applicationId}/${documentType}`, formData, {
                headers: {
                  'Content-Type': 'multipart/form-data'
                }
              })
            );
          } catch (uploadError) {
            console.error(`Error uploading ${documentType}:`, uploadError);
          }
        }
      }

      // Wait for all uploads to complete
      if (documentUploads.length > 0) {
        await Promise.all(documentUploads);
      }

      // Step 4: Show success message
      setMessage('✅ Application submitted successfully with all documents!');
      
      setTimeout(() => {
        navigate('/student/dashboard/applications');
      }, 3000);
      
    } catch (error) {
      console.error('Application error:', error);
      setMessage(error.response?.data?.message || 'Application failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const validateRequirements = () => {
    const errors = [];
    
    // Check each required subject has grade
    formData.subjects.forEach((subject, index) => {
      if (!subject.subject_name) {
        errors.push(`Subject ${index + 1} name is required`);
      }
      if (!subject.grade) {
        errors.push(`Grade for ${subject.subject_name || `Subject ${index + 1}`} is required`);
      }
    });
    
    return errors;
  };

  // Parse requirements for display
  let requirements = [];
  try {
    if (course && course.requirements) {
      if (typeof course.requirements === 'string') {
        requirements = JSON.parse(course.requirements);
      } else {
        requirements = course.requirements;
      }
    }
  } catch (error) {
    console.error('Error parsing requirements for display:', error);
  }

  // Check if student meets all requirements
  const meetsAllRequirements = () => {
    if (!formData.subjects.length) return false;
    
    for (const subject of formData.subjects) {
      if (subject.required && subject.required_grade && subject.grade) {
        const studentGradeIndex = gradeHierarchy.indexOf(subject.grade);
        const requiredGradeIndex = gradeHierarchy.indexOf(subject.required_grade);
        
        if (studentGradeIndex === -1 || studentGradeIndex < requiredGradeIndex) {
          return false;
        }
      }
    }
    
    return true;
  };

  const canSubmit = meetsAllRequirements();

  if (!course) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <div style={{ flex: '1', padding: '60px 40px', textAlign: 'center' }}>
          <p>Loading course details for ID: {courseId}</p>
          {message && <p style={{ color: 'red' }}>{message}</p>}
          <button 
            onClick={() => navigate('/student/dashboard/courses')}
            style={{ 
              padding: '15px 30px', 
              backgroundColor: '#000', 
              color: '#fff', 
              border: 'none',
              cursor: 'pointer',
              marginTop: '30px',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            Back to Courses
          </button>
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
        maxWidth: '900px', 
        margin: '0 auto', 
        padding: '100px 40px',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{ 
          borderBottom: '2px solid #000', 
          paddingBottom: '30px',
          marginBottom: '40px'
        }}>
          <h1 style={{ 
            margin: '0 0 15px 0',
            fontSize: '36px',
            fontWeight: 'bold' 
          }}>
            Apply for Course
          </h1>
          <p style={{ 
            margin: '8px 0',
            fontSize: '18px',
            color: '#666' 
          }}>
            {course.name} - {course.institute_name}
          </p>
          <p style={{ 
            margin: '8px 0',
            fontSize: '16px',
            color: '#666' 
          }}>
            Fee: M{course.fee_amount} • {course.study_mode?.replace('_', ' ') || 'Full Time'}
          </p>
          
          {/* Course Requirements Section */}
          {requirements.length > 0 && (
            <div style={{ 
              marginTop: '20px',
              padding: '15px',
              backgroundColor: '#f8f8f8',
              border: '1px solid #e0e0e0',
              borderRadius: '6px'
            }}>
              <h4 style={{ 
                margin: '0 0 10px 0',
                fontSize: '16px',
                fontWeight: 'bold',
                color: '#000'
              }}>
                📋 Course Requirements
              </h4>
              <ul style={{ 
                margin: '0',
                paddingLeft: '20px',
                listStyleType: 'none'
              }}>
                {requirements.map((req, index) => (
                  <li key={index} style={{ 
                    marginBottom: '8px',
                    fontSize: '14px',
                    color: '#333',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px'
                  }}>
                    <span style={{ 
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      backgroundColor: req.required === false ? '#666' : '#000',
                      color: '#fff',
                      textTransform: 'uppercase'
                    }}>
                      {req.required === false ? 'Optional' : 'Required'}
                    </span>
                    {req.type === 'subject' ? (
                      <span>
                        <strong>{req.subject}</strong>: Minimum grade {req.grade}
                      </span>
                    ) : (
                      <span>{req.text}</span>
                    )}
                  </li>
                ))}
              </ul>
              <p style={{ margin: '10px 0 0 0', fontSize: '13px', color: '#666', fontStyle: 'italic' }}>
                You must meet all minimum grade requirements to apply.
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          {/* Personal Information */}
          <div style={{ 
            marginBottom: '40px',
            border: '1px solid #ddd', 
            padding: '30px',
            backgroundColor: '#fff' 
          }}>
            <h3 style={{ 
              margin: '0 0 25px 0',
              fontSize: '22px',
              borderBottom: '1px solid #000', 
              paddingBottom: '15px'
            }}>
              Personal Information
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>First Name *</label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  required
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Last Name *</label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  required
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>National ID *</label>
                <input
                  type="text"
                  name="national_id"
                  value={formData.national_id}
                  onChange={handleInputChange}
                  required
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Date of Birth *</label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={formData.date_of_birth}
                  onChange={handleInputChange}
                  required
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                />
              </div>
            </div>

            <div style={{ marginTop: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
              />
            </div>
          </div>

          {/* Educational Background */}
          <div style={{ 
            marginBottom: '40px',
            border: '1px solid #ddd', 
            padding: '30px',
            backgroundColor: '#fff' 
          }}>
            <h3 style={{ 
              margin: '0 0 25px 0',
              fontSize: '22px',
              borderBottom: '1px solid #000', 
              paddingBottom: '15px'
            }}>
              Educational Background
            </h3>
            
            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>High School Name *</label>
              <input
                type="text"
                name="high_school_name"
                value={formData.high_school_name}
                onChange={handleInputChange}
                required
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
              />
            </div>

            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Graduation Year *</label>
              <input
                type="number"
                name="graduation_year"
                value={formData.graduation_year}
                onChange={handleInputChange}
                required
                min="1900"
                max="2030"
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd' }}
                placeholder="e.g., 2023"
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <label style={{ fontWeight: 'bold', fontSize: '16px' }}>Subjects and Grades *</label>
                <span style={{ fontSize: '14px', color: '#666' }}>
                  {formData.subjects.length}/8 subjects
                </span>
              </div>
              
              {/* Grade validation warning */}
              {gradeError && (
                <div style={{ 
                  marginBottom: '15px',
                  padding: '12px',
                  backgroundColor: '#ffebee',
                  border: '1px solid #f44336',
                  borderRadius: '6px'
                }}>
                  <p style={{ margin: '0', color: '#c62828', fontSize: '14px', fontWeight: 'bold' }}>
                    ⚠️ Grade Requirement Not Met
                  </p>
                  <p style={{ margin: '5px 0 0 0', color: '#333', fontSize: '13px' }}>
                    {gradeError}
                  </p>
                </div>
              )}
              
              {formData.subjects.map((subject, index) => (
                <div key={index} style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '2fr 1fr 1fr auto', 
                  gap: '15px', 
                  marginBottom: '15px', 
                  alignItems: 'end',
                  padding: subject.required ? '12px' : '0',
                  backgroundColor: subject.required ? '#f8f8f8' : 'transparent',
                  border: subject.required ? '1px solid #e0e0e0' : 'none',
                  borderRadius: subject.required ? '6px' : '0'
                }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px' }}>
                      Subject {subject.required && <span style={{ color: '#000', fontSize: '12px' }}>(Required)</span>}
                    </label>
                    <input
                      type="text"
                      value={subject.subject_name}
                      onChange={(e) => handleSubjectChange(index, 'subject_name', e.target.value)}
                      required
                      readOnly={subject.required}
                      style={{ 
                        width: '100%', 
                        padding: '10px', 
                        border: '1px solid #ddd',
                        backgroundColor: subject.required ? '#f0f0f0' : '#fff',
                        cursor: subject.required ? 'not-allowed' : 'text'
                      }}
                      placeholder={subject.required ? "Pre-filled from requirements" : "e.g., Mathematics"}
                    />
                    {subject.required && subject.required_grade && (
                      <div style={{ marginTop: '5px' }}>
                        <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>
                          Minimum grade required: <strong>{subject.required_grade}</strong>
                        </p>
                        <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#888' }}>
                          Valid grades: {gradeHierarchy.join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px' }}>Your Grade *</label>
                    <input
                      type="text"
                      value={subject.grade}
                      onChange={(e) => handleSubjectChange(index, 'grade', e.target.value.toUpperCase())}
                      required
                      style={{ 
                        width: '100%', 
                        padding: '10px', 
                        border: subject.grade && subject.required_grade && gradeHierarchy.indexOf(subject.grade) < gradeHierarchy.indexOf(subject.required_grade) 
                          ? '2px solid #f44336' 
                          : '1px solid #ddd'
                      }}
                      placeholder="e.g., A, B, C"
                    />
                    {subject.grade && subject.required_grade && (
                      <p style={{ 
                        margin: '5px 0 0 0', 
                        fontSize: '12px', 
                        color: gradeHierarchy.indexOf(subject.grade) >= gradeHierarchy.indexOf(subject.required_grade) 
                          ? '#4caf50' 
                          : '#f44336'
                      }}>
                        {gradeHierarchy.indexOf(subject.grade) >= gradeHierarchy.indexOf(subject.required_grade) 
                          ? '✓ Meets requirement' 
                          : '✗ Below minimum'
                        }
                      </p>
                    )}
                  </div>
                  {!subject.required && (
                    <button
                      type="button"
                      onClick={() => removeSubject(index)}
                      disabled={formData.subjects.length === 1}
                      style={{ 
                        padding: '10px 15px',
                        backgroundColor: formData.subjects.length === 1 ? '#ccc' : '#666', 
                        color: '#fff', 
                        border: 'none',
                        cursor: formData.subjects.length === 1 ? 'not-allowed' : 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      Remove
                    </button>
                  )}
                  {subject.required && (
                    <div style={{ padding: '10px 15px', color: '#666', fontSize: '12px', textAlign: 'center' }}>
                      Required
                    </div>
                  )}
                </div>
              ))}
              
              {/* Show Add Additional Subject button only for non-required subjects */}
              {formData.subjects.filter(s => !s.required).length < 3 && (
                <button
                  type="button"
                  onClick={addSubject}
                  style={{ 
                    padding: '12px 20px',
                    backgroundColor: '#000', 
                    color: '#fff', 
                    border: 'none',
                    cursor: 'pointer',
                    marginTop: '15px',
                    fontSize: '15px'
                  }}
                >
                  Add Additional Subject
                </button>
              )}
            </div>
          </div>

          {/* Documents Upload - UPDATED SECTION */}
          <div style={{ 
            marginBottom: '40px',
            border: '1px solid #ddd', 
            padding: '30px',
            backgroundColor: '#fff' 
          }}>
            <h3 style={{ 
              margin: '0 0 25px 0',
              fontSize: '22px',
              borderBottom: '1px solid #000', 
              paddingBottom: '15px'
            }}>
              Required Documents
            </h3>
            
            {/* Transcript */}
            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                High School Transcript * <span style={{ fontWeight: 'normal', color: '#666', fontSize: '14px' }}>(PDF, JPG, PNG, max 5MB)</span>
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('transcript', e.target.files[0])}
                required
                style={{ padding: '10px 0', width: '100%' }}
              />
              {uploadedFiles.transcript && (
                <div style={{ 
                  marginTop: '10px', 
                  padding: '10px', 
                  backgroundColor: '#f0f0f0',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <span style={{ fontSize: '14px', color: '#4caf50', fontWeight: 'bold' }}>✅ Selected:</span>
                  <strong style={{ fontSize: '14px' }}>{uploadedFiles.transcript.name}</strong>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    ({(uploadedFiles.transcript.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                  {uploadedFiles.transcript.preview && (
                    <img 
                      src={uploadedFiles.transcript.preview} 
                      alt="Preview" 
                      style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                </div>
              )}
            </div>
            
            {/* ID Copy */}
            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                National ID Copy * <span style={{ fontWeight: 'normal', color: '#666', fontSize: '14px' }}>(PDF, JPG, PNG, max 5MB)</span>
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('id_copy', e.target.files[0])}
                required
                style={{ padding: '10px 0', width: '100%' }}
              />
              {uploadedFiles.id_copy && (
                <div style={{ 
                  marginTop: '10px', 
                  padding: '10px', 
                  backgroundColor: '#f0f0f0',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <span style={{ fontSize: '14px', color: '#4caf50', fontWeight: 'bold' }}>✅ Selected:</span>
                  <strong style={{ fontSize: '14px' }}>{uploadedFiles.id_copy.name}</strong>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    ({(uploadedFiles.id_copy.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                  {uploadedFiles.id_copy.preview && (
                    <img 
                      src={uploadedFiles.id_copy.preview} 
                      alt="Preview" 
                      style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                </div>
              )}
            </div>
            
            {/* Birth Certificate (Optional) */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                Birth Certificate <span style={{ fontWeight: 'normal', color: '#666', fontSize: '14px' }}>(PDF, JPG, PNG, max 5MB - Optional)</span>
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('birth_certificate', e.target.files[0])}
                style={{ padding: '10px 0', width: '100%' }}
              />
              {uploadedFiles.birth_certificate && (
                <div style={{ 
                  marginTop: '10px', 
                  padding: '10px', 
                  backgroundColor: '#f0f0f0',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <span style={{ fontSize: '14px', color: '#4caf50', fontWeight: 'bold' }}>✅ Selected:</span>
                  <strong style={{ fontSize: '14px' }}>{uploadedFiles.birth_certificate.name}</strong>
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    ({(uploadedFiles.birth_certificate.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                  {uploadedFiles.birth_certificate.preview && (
                    <img 
                      src={uploadedFiles.birth_certificate.preview} 
                      alt="Preview" 
                      style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                </div>
              )}
            </div>
            
            <div style={{ 
              marginTop: '20px',
              padding: '15px',
              backgroundColor: '#f8f8f8',
              borderRadius: '6px',
              fontSize: '13px',
              color: '#666'
            }}>
              <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>📝 Note:</p>
              <p style={{ margin: '0' }}>
                • Files will be uploaded after your application is created<br />
                • Maximum file size: 5MB each<br />
                • Accepted formats: PDF, JPG, JPEG, PNG<br />
                • Transcript and ID Copy are required, Birth Certificate is optional
              </p>
            </div>
          </div>

          {/* Submit Button - UPDATED with duplicate application check */}
          <button 
            type="submit" 
            disabled={loading || !canSubmit || hasExistingApplication}
            style={{ 
              padding: '18px 30px',
              backgroundColor: hasExistingApplication ? '#666' : (loading || !canSubmit ? '#666' : '#000'), 
              color: '#fff', 
              border: 'none',
              cursor: hasExistingApplication || loading || !canSubmit ? 'not-allowed' : 'pointer',
              fontSize: '18px',
              fontWeight: 'bold',
              width: '100%',
              marginBottom: '30px',
              opacity: (canSubmit && !hasExistingApplication) ? 1 : 0.6
            }}
          >
            {hasExistingApplication ? 'Already Applied' : 
             loading ? 'Submitting Application...' : 
             !canSubmit ? 'Please Meet All Requirements First' : 'Submit Application'}
          </button>
        </form>

        {/* Messages Section */}
        {message && (
          <div style={{ 
            marginTop: '30px',
            padding: '20px',
            backgroundColor: message.includes('successfully') || message.includes('✅') ? '#f0f0f0' : 
                           message.includes('⚠️') ? '#fff3cd' : '#f0f0f0',
            border: `2px solid ${message.includes('successfully') || message.includes('✅') ? '#4caf50' : 
                     message.includes('⚠️') ? '#ff9800' : '#000'}`,
            color: '#000',
            fontSize: '16px',
            borderRadius: '6px'
          }}>
            {message}
            {hasExistingApplication && (
              <div style={{ marginTop: '15px' }}>
                <button
                  onClick={() => navigate('/student/dashboard/applications')}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#000',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold'
                  }}
                >
                  View My Applications
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}