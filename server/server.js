import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// For ES modules, get __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/logos', express.static(path.join(__dirname, 'public', 'logos')));
app.use('/courses', express.static(path.join(__dirname, 'public', 'courses'))); // ADDED: Serve course images

// Database connection
let db;
try {
  db = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', // Your MySQL password
    database: 'career_guidance_portal'
  });
  console.log('✅ MySQL Connected');
} catch (error) {
  console.error('❌ Database connection failed:', error.message);
  process.exit(1);
}

// ==================== FILE UPLOAD CONFIGURATION ====================
// Ensure public/logos directory exists
const logosDir = path.join(__dirname, 'public', 'logos');
if (!fs.existsSync(logosDir)) {
  fs.mkdirSync(logosDir, { recursive: true });
}

// ADDED: Ensure public/courses directory exists for course images
const coursesDir = path.join(__dirname, 'public', 'courses');
if (!fs.existsSync(coursesDir)) {
  fs.mkdirSync(coursesDir, { recursive: true });
}

// Configure multer for institute logos
const logoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, logosDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename: institute-{id}-{timestamp}.{ext}
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'institute-' + req.instituteId + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// ADDED: Configure multer for course images
const courseImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, coursesDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename: course-{timestamp}.{ext}
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'course-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: logoStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// ADDED: Multer for course images
const courseImageUpload = multer({
  storage: courseImageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// =============================================
// 🔐 GMAIL CREDENTIALS
// =============================================
const GMAIL_USER = 'napoli65605@gmail.com';
const GMAIL_APP_PASSWORD = 'zxysfpritfqnfsrl';
// =============================================

// Email transporter (using real Gmail)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD
  }
});

console.log('📧 Gmail transporter configured for real email verification');

// Helper functions
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};

const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user.id, 
      email: user.email, 
      role: user.role 
    },
    'your_jwt_secret',
    { expiresIn: '7d' }
  );
};

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, 'your_jwt_secret', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// ==================== AUTHENTICATION MIDDLEWARE ====================

const authenticateInstitute = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    // Verify the token using the same secret as in generateToken
    const decoded = jwt.verify(token, 'your_jwt_secret');
    
    // Get user from database
    const [users] = await db.execute(
      'SELECT * FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = users[0];

    // Check if user is an institute
    if (user.role !== 'institute') {
      return res.status(403).json({ message: 'Access denied. Institute role required.' });
    }

    // Get institute ID
    const [institutes] = await db.execute(
      'SELECT id FROM institutes WHERE user_id = ?',
      [user.id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute profile not found' });
    }

    // Set institute ID in request
    req.instituteId = institutes[0].id;
    req.user = user;
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    
    return res.status(500).json({ message: 'Authentication failed' });
  }
};

// ==================== ROUTES ====================

// Root route
app.get('/', (req, res) => {
  res.json({
    message: '🎓 Career Guidance Portal API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/profile',
        logout: 'POST /api/auth/logout',
        verifyEmail: 'POST /api/auth/verify-email',
        resendVerification: 'POST /api/auth/resend-verification'
      }
    },
    database: 'Connected ✅'
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    message: 'Server is running!',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Get featured faculties for homepage - PUBLIC ROUTE
app.get('/api/faculties/featured', async (req, res) => {
  try {
    console.log('🔍 Fetching featured faculties...');
    
    const [faculties] = await db.execute(`
      SELECT 
        f.id,
        f.name,
        f.description,
        i.name as institute_name,
        i.city,
        i.logo_url as institute_logo,
        COUNT(DISTINCT c.id) as course_count
      FROM faculties f
      JOIN institutes i ON f.institute_id = i.id
      LEFT JOIN courses c ON f.id = c.faculty_id
      WHERE (i.status = 'approved' OR i.status IS NULL)
      GROUP BY f.id, f.name, f.description, i.name, i.city, i.logo_url
      ORDER BY RAND()
      LIMIT 4
    `);

    console.log('📊 Raw faculties found:', faculties.length);

    // For each faculty, get a random course image
    const facultiesWithImages = await Promise.all(
      faculties.map(async (faculty) => {
        try {
          // Get random course image for this faculty
          const [courseImages] = await db.execute(`
            SELECT featured_image 
            FROM courses 
            WHERE faculty_id = ? 
            AND featured_image IS NOT NULL
            AND featured_image != ''
            ORDER BY RAND()
            LIMIT 1
          `, [faculty.id]);

          const randomCourseImage = courseImages.length > 0 ? courseImages[0].featured_image : null;

          return {
            id: faculty.id,
            name: faculty.name,
            description: faculty.description,
            featured_image: randomCourseImage,
            institute_name: faculty.institute_name,
            city: faculty.city,
            institute_logo: faculty.institute_logo,
            course_count: faculty.course_count || 0
          };
        } catch (error) {
          console.error(`Error getting image for faculty ${faculty.id}:`, error);
          return {
            id: faculty.id,
            name: faculty.name,
            description: faculty.description,
            featured_image: null,
            institute_name: faculty.institute_name,
            city: faculty.city,
            institute_logo: faculty.institute_logo,
            course_count: faculty.course_count || 0
          };
        }
      })
    );

    console.log('✅ Final faculties with images:', facultiesWithImages.length);
    
    res.json(facultiesWithImages);
  } catch (error) {
    console.error('❌ Get featured faculties error:', error);
    res.status(500).json({ 
      message: 'Server error fetching featured faculties',
      error: error.message 
    });
  }
});




// Register with email verification
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, role, first_name, last_name, institute_name } = req.body;

    // Validate required fields
    if (!email || !password || !role) {
      return res.status(400).json({ message: 'Email, password, and role are required' });
    }

    // Check if user exists
    const [existing] = await db.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Generate verification token
    const verificationToken = Math.random().toString(36).substring(2) + Date.now().toString(36);

    // Create user
    const [userResult] = await db.execute(
      'INSERT INTO users (email, password, role, verification_token) VALUES (?, ?, ?, ?)',
      [email, hashedPassword, role, verificationToken]
    );

    const userId = userResult.insertId;

    // Create profile based on role
    if (role === 'student') {
      if (!first_name || !last_name) {
        return res.status(400).json({ message: 'First name and last name are required for students' });
      }
      await db.execute(
        'INSERT INTO students (user_id, first_name, last_name) VALUES (?, ?, ?)',
        [userId, first_name, last_name]
      );
    } else if (role === 'institute') {
      if (!institute_name) {
        return res.status(400).json({ message: 'Institute name is required for institutions' });
      }
      await db.execute(
        'INSERT INTO institutes (user_id, name) VALUES (?, ?)',
        [userId, institute_name]
      );
    }

    // Send verification email
    const verificationUrl = `http://localhost:5173/verify-email?token=${verificationToken}`;
    
    const mailOptions = {
      from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
      to: email,
      subject: 'Verify Your Email - Career Portal Lesotho',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #007bff;">Welcome to Career Portal Lesotho! 🎓</h2>
          <p>Hello ${first_name || institute_name},</p>
          <p>Thank you for registering with Career Portal Lesotho. To complete your registration, please verify your email address by clicking the button below:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          
          <p>Or copy and paste this link in your browser:</p>
          <p style="background-color: #f8f9fa; padding: 10px; border-radius: 4px; word-break: break-all;">
            ${verificationUrl}
          </p>
          
          <p>This link will expire in 24 hours.</p>
          
          <p>If you didn't create an account, please ignore this email.</p>
          
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
          <p style="color: #6b7280; font-size: 14px;">
            Career Portal Lesotho Team<br>
            Connecting students with education opportunities
          </p>
        </div>
      `
    };

    // Send email
    await transporter.sendMail(mailOptions);
    console.log('📧 Verification email sent to:', email);

    res.status(201).json({ 
      message: 'User registered successfully. Please check your email for verification instructions.'
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Verify email
app.post('/api/auth/verify-email', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Verification token is required' });
    }

    // Find user by verification token
    const [users] = await db.execute(
      'SELECT id, email FROM users WHERE verification_token = ?',
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid verification token' });
    }

    const user = users[0];

    // Mark user as verified and clear token
    await db.execute(
      'UPDATE users SET is_verified = TRUE, verification_token = NULL WHERE id = ?',
      [user.id]
    );

    res.json({ message: 'Email verified successfully! You can now login.' });

  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ message: 'Server error during email verification' });
  }
});

// Resend verification email
app.post('/api/auth/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Find user
    const [users] = await db.execute(
      'SELECT id, is_verified, verification_token FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    const user = users[0];

    if (user.is_verified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    // Generate new verification token
    const newVerificationToken = Math.random().toString(36).substring(2) + Date.now().toString(36);
    
    // Update user with new token
    await db.execute(
      'UPDATE users SET verification_token = ? WHERE id = ?',
      [newVerificationToken, user.id]
    );

    // Send new verification email
    const verificationUrl = `http://localhost:3000/verify-email?token=${newVerificationToken}`;
    
    const mailOptions = {
      from: '"Khatala Career Portal" <noreply@careerportalls.org>',
      to: email,
      subject: 'Verify Your Email - Khatala Career Portal',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #007bff;">Verify Your Email</h2>
          <p>We received a request to resend your verification email.</p>
          <p>Please click the button below to verify your email address:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          
          <p>Or copy and paste this link in your browser:</p>
          <p style="background-color: #f8f9fa; padding: 10px; border-radius: 4px; word-break: break-all;">
            ${verificationUrl}
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('📧 Verification email resent to:', email);

    res.json({ message: 'Verification email sent successfully' });

  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login (updated to check verification)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const [users] = await db.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const user = users[0];

    // Check password
    const validPassword = await comparePassword(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Check if email is verified
    if (!user.is_verified) {
      return res.status(400).json({ 
        message: 'Please verify your email before logging in.',
        needsVerification: true
      });
    }

    // Generate token
    const token = generateToken(user);

    // Get profile based on role
    let profile = null;
    if (user.role === 'student') {
      const [students] = await db.execute(
        'SELECT * FROM students WHERE user_id = ?',
        [user.id]
      );
      profile = students[0];
    } else if (user.role === 'institute') {
      const [institutes] = await db.execute(
        'SELECT * FROM institutes WHERE user_id = ?',
        [user.id]
      );
      profile = institutes[0];
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      },
      profile
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Get profile
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let profile = null;
    if (userRole === 'student') {
      const [students] = await db.execute(
        'SELECT * FROM students WHERE user_id = ?',
        [userId]
      );
      profile = students[0];
    } else if (userRole === 'institute') {
      const [institutes] = await db.execute(
        'SELECT * FROM institutes WHERE user_id = ?',
        [userId]
      );
      profile = institutes[0];
    } else if (userRole === 'admin') {
      profile = { role: 'admin' };
    }

    res.json({
      user: req.user,
      profile
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

// Logout
app.post('/api/auth/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logout successful' });
});

// ==================== INSTITUTE ROUTES (PROTECTED) ====================

// Get current institute profile
app.get('/api/institutes/my-institute', authenticateInstitute, async (req, res) => {
  try {
    const [institutes] = await db.execute(
      'SELECT * FROM institutes WHERE id = ?',
      [req.instituteId]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    res.json(institutes[0]);
  } catch (error) {
    console.error('Get institute error:', error);
    res.status(500).json({ message: 'Server error fetching institute' });
  }
});

// Upload logo - FILE UPLOAD VERSION
app.post('/api/upload/logo', authenticateInstitute, upload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // File path relative to public directory - simpler URL
    const logo_url = `/logos/${req.file.filename}`;
    
    await db.execute(
      'UPDATE institutes SET logo_url = ? WHERE id = ?',
      [logo_url, req.instituteId]
    );

    res.json({ 
      message: 'Logo uploaded successfully',
      logo_url: logo_url 
    });
  } catch (error) {
    console.error('Logo upload error:', error);
    res.status(500).json({ message: 'Server error uploading logo' });
  }
});

// ADDED: Upload course image
app.post('/api/upload/course-image', authenticateInstitute, courseImageUpload.single('course_image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const image_url = `/courses/${req.file.filename}`;
    
    res.json({ 
      message: 'Course image uploaded successfully',
      image_url: image_url 
    });
  } catch (error) {
    console.error('Course image upload error:', error);
    res.status(500).json({ message: 'Server error uploading course image' });
  }
});

// Delete logo and remove file
app.delete('/api/institutes/logo', authenticateInstitute, async (req, res) => {
  try {
    // Get current logo URL
    const [institutes] = await db.execute(
      'SELECT logo_url FROM institutes WHERE id = ?',
      [req.instituteId]
    );

    if (institutes.length > 0 && institutes[0].logo_url) {
      const logoUrl = institutes[0].logo_url;
      
      // Extract filename from URL and delete the file
      const filename = path.basename(logoUrl);
      const filePath = path.join(logosDir, filename);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Update database
    await db.execute(
      'UPDATE institutes SET logo_url = NULL WHERE id = ?',
      [req.instituteId]
    );

    res.json({ message: 'Logo removed successfully' });
  } catch (error) {
    console.error('Delete logo error:', error);
    res.status(500).json({ message: 'Server error removing logo' });
  }
});

// ==================== INSTITUTE PROFILE ROUTES ====================

// Get institute profile
app.get('/api/institutes/profile', authenticateInstitute, async (req, res) => {
  try {
    const [institutes] = await db.execute(
      'SELECT * FROM institutes WHERE id = ?',
      [req.instituteId]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    res.json(institutes[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

// Update institute profile - FIXED VERSION
app.put('/api/institutes/profile', authenticateInstitute, async (req, res) => {
  try {
    const {
      name,
      description,
      address,
      city,
      phone,
      email,
      website,
      established_year,
      institution_type,
      logo_url
    } = req.body;

    console.log('📝 Profile update request for institute:', req.instituteId);
    console.log('📦 Update data:', req.body);

    if (!name) {
      return res.status(400).json({ message: 'Institute name is required' });
    }

    // First, let's check what columns actually exist in the institutes table
    const [columns] = await db.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'institutes' 
      AND TABLE_SCHEMA = 'career_guidance_portal'
    `);

    const existingColumns = columns.map(col => col.COLUMN_NAME);
    console.log('📊 Existing columns in institutes table:', existingColumns);

    // Build dynamic update query based on available columns
    let updateFields = [];
    let updateValues = [];

    // Always include these basic fields
    updateFields.push('name = ?', 'updated_at = CURRENT_TIMESTAMP');
    updateValues.push(name);

    // Only include fields that exist in the table
    if (existingColumns.includes('description') && description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }

    if (existingColumns.includes('address') && address !== undefined) {
      updateFields.push('address = ?');
      updateValues.push(address);
    }

    if (existingColumns.includes('city') && city !== undefined) {
      updateFields.push('city = ?');
      updateValues.push(city);
    }

    if (existingColumns.includes('phone') && phone !== undefined) {
      updateFields.push('phone = ?');
      updateValues.push(phone);
    }

    if (existingColumns.includes('email') && email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }

    if (existingColumns.includes('website') && website !== undefined) {
      updateFields.push('website = ?');
      updateValues.push(website);
    }

    if (existingColumns.includes('established_year') && established_year !== undefined) {
      updateFields.push('established_year = ?');
      updateValues.push(established_year);
    }

    if (existingColumns.includes('institution_type') && institution_type !== undefined) {
      updateFields.push('institution_type = ?');
      updateValues.push(institution_type);
    }

    if (existingColumns.includes('logo_url') && logo_url !== undefined) {
      updateFields.push('logo_url = ?');
      updateValues.push(logo_url);
    }

    // Add the institute ID as the last parameter
    updateValues.push(req.instituteId);

    const updateQuery = `UPDATE institutes SET ${updateFields.join(', ')} WHERE id = ?`;
    console.log('🔧 Update query:', updateQuery);
    console.log('📋 Update values:', updateValues);

    const result = await db.execute(updateQuery, updateValues);
    console.log('✅ Profile update successful, affected rows:', result[0].affectedRows);

    res.json({ message: 'Profile updated successfully' });

  } catch (error) {
    console.error('❌ Update profile error:', error);
    console.error('❌ Error details:', error.message);
    console.error('❌ SQL error code:', error.code);
    
    // More specific error messages
    if (error.code === 'ER_BAD_FIELD_ERROR') {
      return res.status(500).json({ message: 'Database field error. Check if all columns exist.' });
    }
    
    res.status(500).json({ message: 'Server error updating profile: ' + error.message });
  }
});

// Add faculty
app.post('/api/institutes/faculties', authenticateInstitute, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Faculty name is required' });
    }

    console.log('📝 Adding faculty for institute:', req.instituteId);

    const [result] = await db.execute(
      'INSERT INTO faculties (institute_id, name, description) VALUES (?, ?, ?)',
      [req.instituteId, name, description]
    );

    res.status(201).json({ 
      message: 'Faculty added successfully',
      facultyId: result.insertId 
    });

  } catch (error) {
    console.error('Add faculty error:', error);
    res.status(500).json({ message: 'Server error adding faculty' });
  }
});

// Get institute faculties
app.get('/api/institutes/faculties', authenticateInstitute, async (req, res) => {
  try {
    const [faculties] = await db.execute(
      'SELECT * FROM faculties WHERE institute_id = ? ORDER BY name',
      [req.instituteId]
    );

    res.json(faculties);
  } catch (error) {
    console.error('Get faculties error:', error);
    res.status(500).json({ message: 'Server error fetching faculties' });
  }
});

// Get institute faculties for dashboard
app.get('/api/institutes/my-faculties', authenticateInstitute, async (req, res) => {
  try {
    const [faculties] = await db.execute(
      'SELECT * FROM faculties WHERE institute_id = ? ORDER BY name',
      [req.instituteId]
    );

    res.json(faculties);
  } catch (error) {
    console.error('Get faculties error:', error);
    res.status(500).json({ message: 'Server error fetching faculties' });
  }
});

// Get institute stats
app.get('/api/institutes/stats', authenticateInstitute, async (req, res) => {
  try {
    const [stats] = await db.execute(`
      SELECT 
        COUNT(*) as total_applications,
        SUM(CASE WHEN a.status = 'submitted' THEN 1 ELSE 0 END) as new_applications,
        SUM(CASE WHEN a.status = 'under_review' THEN 1 ELSE 0 END) as under_review,
        SUM(CASE WHEN a.status = 'accepted' THEN 1 ELSE 0 END) as accepted,
        SUM(CASE WHEN a.status = 'rejected' THEN 1 ELSE 0 END) as rejected
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE f.institute_id = ?
    `, [req.instituteId]);

    res.json(stats[0]);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Server error fetching stats' });
  }
});

// UPDATED: Add course with image upload
app.post('/api/institutes/courses', authenticateInstitute, courseImageUpload.single('featured_image'), async (req, res) => {
  try {
    const { faculty_id, name, description, fee_amount, seats_available } = req.body;

    if (!faculty_id || !name) {
      return res.status(400).json({ message: 'Faculty and course name are required' });
    }

    // Verify that the faculty belongs to this institute
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ? AND institute_id = ?',
      [faculty_id, req.instituteId]
    );

    if (facultyCheck.length === 0) {
      return res.status(403).json({ message: 'Faculty not found or access denied' });
    }

    // Handle course image
    let featured_image = null;
    if (req.file) {
      featured_image = `/courses/${req.file.filename}`;
    }

    const [result] = await db.execute(
      'INSERT INTO courses (faculty_id, name, description, fee_amount, seats_available, featured_image) VALUES (?, ?, ?, ?, ?, ?)',
      [faculty_id, name, description, fee_amount, seats_available, featured_image]
    );

    res.status(201).json({ 
      message: 'Course added successfully',
      courseId: result.insertId,
      featured_image: featured_image
    });

  } catch (error) {
    console.error('Add course error:', error);
    res.status(500).json({ message: 'Server error adding course' });
  }
});

// Get courses for institute
app.get('/api/institutes/courses', authenticateInstitute, async (req, res) => {
  try {
    const [courses] = await db.execute(`
      SELECT c.*, f.name as faculty_name 
      FROM courses c 
      JOIN faculties f ON c.faculty_id = f.id 
      WHERE f.institute_id = ?
      ORDER BY c.name
    `, [req.instituteId]);

    res.json(courses);
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Server error fetching courses' });
  }
});

// Get applications for institute - UPDATED QUERY to include admission decisions
app.get('/api/institutes/applications', authenticateInstitute, async (req, res) => {
  try {
    const [applications] = await db.execute(`
      SELECT 
        a.*,
        c.name as course_name,
        s.first_name,
        s.last_name,
        u.email as student_email,
        CONCAT(s.first_name, ' ', s.last_name) as student_name,
        ad.decision as admission_decision,
        ad.is_published as decision_published,
        ad.decision_notes
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN admission_decisions ad ON a.id = ad.application_id
      WHERE f.institute_id = ?
      ORDER BY a.application_date DESC
    `, [req.instituteId]);

    res.json(applications);
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
});

// Update application status - MODIFIED to prevent conflicts with admission decisions
app.put('/api/institutes/applications/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Verify the application belongs to this institute
    const [applicationCheck] = await db.execute(`
      SELECT a.id 
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE a.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (applicationCheck.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if there's an admission decision for this application
    const [existingDecision] = await db.execute(
      'SELECT id FROM admission_decisions WHERE application_id = ?',
      [id]
    );

    if (existingDecision.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot update application status directly when admission decision exists. Use the admission decisions API.' 
      });
    }

    await db.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [status, id]
    );

    res.json({ message: 'Application status updated successfully' });
  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({ message: 'Server error updating application' });
  }
});


// ==================== ADMISSION DECISIONS ROUTES ====================


// Create or update admission decision - FIXED VERSION
app.post('/api/institutes/admission-decisions', authenticateInstitute, async (req, res) => {
  try {
    const { application_id, decision, decision_notes } = req.body;

    console.log('📝 Making admission decision:', { application_id, decision });

    // Verify the application belongs to this institute
    const [applicationCheck] = await db.execute(`
      SELECT a.id 
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE a.id = ? AND f.institute_id = ?
    `, [application_id, req.instituteId]);

    if (applicationCheck.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Check if decision already exists
    const [existingDecisions] = await db.execute(
      'SELECT id FROM admission_decisions WHERE application_id = ?',
      [application_id]
    );

    let result;

    if (existingDecisions.length > 0) {
      // Update existing decision
      result = await db.execute(
        'UPDATE admission_decisions SET decision = ?, decision_notes = ?, is_published = FALSE, updated_at = CURRENT_TIMESTAMP WHERE application_id = ?',
        [decision, decision_notes, application_id]
      );
      console.log('✅ Updated existing decision');
    } else {
      // Create new decision
      result = await db.execute(
        'INSERT INTO admission_decisions (application_id, decision, decision_notes, is_published) VALUES (?, ?, ?, FALSE)',
        [application_id, decision, decision_notes]
      );
      console.log('✅ Created new decision');
    }

    // CRITICAL FIX: Update the application status to match the decision
    await db.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [decision, application_id]
    );

    console.log('✅ Updated application status to:', decision);

    res.json({ 
      message: 'Admission decision saved successfully',
      decisionId: existingDecisions.length > 0 ? existingDecisions[0].id : result[0].insertId
    });

  } catch (error) {
    console.error('❌ Save admission decision error:', error);
    res.status(500).json({ 
      message: 'Server error saving admission decision',
      error: error.message 
    });
  }
});


// Get admission decisions (for institute) - IMPROVED QUERY
app.get('/api/institutes/admission-decisions', authenticateInstitute, async (req, res) => {
  try {
    console.log('📋 Fetching admission decisions for institute:', req.instituteId);
    
    const [decisions] = await db.execute(`
      SELECT 
        ad.*,
        a.id as application_id,
        a.student_id,
        a.course_id,
        s.first_name,
        s.last_name,
        u.email as student_email,  -- FIXED: Get email from users table
        c.name as course_name,
        i.name as institute_name,
        CONCAT(s.first_name, ' ', s.last_name) as student_name
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id  -- ADDED: Join with users table for email
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      WHERE f.institute_id = ?
      ORDER BY ad.created_at DESC
    `, [req.instituteId]);

    console.log(`✅ Found ${decisions.length} admission decisions`);
    
    // Log the actual decision data for debugging
    decisions.forEach(decision => {
      console.log(`📝 Decision: ID=${decision.id}, AppID=${decision.application_id}, Decision=${decision.decision}, Published=${decision.is_published}`);
    });
    
    res.json(decisions);
    
  } catch (error) {
    console.error('❌ Get admission decisions error:', error);
    res.status(500).json({ 
      message: 'Server error fetching admission decisions',
      error: error.message 
    });
  }
});




// Publish admission decisions
app.post('/api/institutes/admission-decisions/publish', authenticateInstitute, async (req, res) => {
  try {
    const { decision_ids } = req.body;

    if (!decision_ids || !Array.isArray(decision_ids) || decision_ids.length === 0) {
      return res.status(400).json({ message: 'Decision IDs are required' });
    }

    // Verify all decisions belong to this institute
    const placeholders = decision_ids.map(() => '?').join(',');
    const [decisionsCheck] = await db.execute(`
      SELECT ad.id 
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE ad.id IN (${placeholders}) AND f.institute_id = ?
    `, [...decision_ids, req.instituteId]);

    if (decisionsCheck.length !== decision_ids.length) {
      return res.status(403).json({ message: 'Some decisions not found or access denied' });
    }

    // Publish decisions
    await db.execute(`
      UPDATE admission_decisions 
      SET is_published = TRUE, published_at = CURRENT_TIMESTAMP 
      WHERE id IN (${placeholders})
    `, decision_ids);

    res.json({ message: 'Admission decisions published successfully' });
  } catch (error) {
    console.error('Publish admission decisions error:', error);
    res.status(500).json({ message: 'Server error publishing admission decisions' });
  }
});

// Get published decisions for students
app.get('/api/students/admission-decisions', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get student ID
    const [students] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const student_id = students[0].id;

    const [decisions] = await db.execute(`
      SELECT 
        ad.*,
        c.name as course_name,
        i.name as institute_name,
        i.logo_url as institute_logo
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN courses c ON a.course_id = c.id
      JOIN institutes i ON a.institute_id = i.id
      WHERE a.student_id = ? AND ad.is_published = TRUE
      ORDER BY ad.published_at DESC
    `, [student_id]);

    res.json(decisions);
  } catch (error) {
    console.error('Get student admission decisions error:', error);
    res.status(500).json({ message: 'Server error fetching admission decisions' });
  }
});



// Get courses by faculty for institute
app.get('/api/institutes/faculties/:facultyId/courses', authenticateInstitute, async (req, res) => {
  try {
    const { facultyId } = req.params;

    // Verify faculty belongs to this institute
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ? AND institute_id = ?',
      [facultyId, req.instituteId]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    const [courses] = await db.execute(
      'SELECT * FROM courses WHERE faculty_id = ? ORDER BY name',
      [facultyId]
    );

    res.json(courses);
  } catch (error) {
    console.error('Get faculty courses error:', error);
    res.status(500).json({ message: 'Server error fetching courses' });
  }
});

// Get single faculty (for editing) - PROTECTED
app.get('/api/faculties/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify the faculty belongs to this institute
    const [faculties] = await db.execute(
      'SELECT * FROM faculties WHERE id = ? AND institute_id = ?',
      [id, req.instituteId]
    );

    if (faculties.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    res.json(faculties[0]);

  } catch (error) {
    console.error('Get faculty error:', error);
    res.status(500).json({ message: 'Server error fetching faculty' });
  }
});

// Update faculty - PROTECTED
app.put('/api/faculties/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Faculty name is required' });
    }

    // Verify the faculty belongs to this institute
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ? AND institute_id = ?',
      [id, req.instituteId]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    await db.execute(
      'UPDATE faculties SET name = ?, description = ? WHERE id = ?',
      [name, description, id]
    );

    res.json({ message: 'Faculty updated successfully' });

  } catch (error) {
    console.error('Update faculty error:', error);
    res.status(500).json({ message: 'Server error updating faculty' });
  }
});

// Delete faculty - PROTECTED
app.delete('/api/faculties/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify the faculty belongs to this institute
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ? AND institute_id = ?',
      [id, req.instituteId]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    // First, delete all courses in this faculty (due to foreign key constraints)
    await db.execute('DELETE FROM courses WHERE faculty_id = ?', [id]);

    // Then delete the faculty
    await db.execute('DELETE FROM faculties WHERE id = ?', [id]);

    res.json({ message: 'Faculty and associated courses deleted successfully' });

  } catch (error) {
    console.error('Delete faculty error:', error);
    res.status(500).json({ message: 'Server error deleting faculty' });
  }
});

// UPDATED: Update course with image upload
app.put('/api/courses/:id', authenticateInstitute, courseImageUpload.single('featured_image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, fee_amount, seats_available } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Course name is required' });
    }

    // Verify the course belongs to this institute
    const [courseCheck] = await db.execute(`
      SELECT c.id 
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Handle course image update
    let updateFields = ['name = ?', 'description = ?', 'fee_amount = ?', 'seats_available = ?'];
    let updateValues = [name, description, fee_amount, seats_available];

    if (req.file) {
      const featured_image = `/courses/${req.file.filename}`;
      updateFields.push('featured_image = ?');
      updateValues.push(featured_image);
    }

    updateValues.push(id);

    const updateQuery = `UPDATE courses SET ${updateFields.join(', ')} WHERE id = ?`;
    await db.execute(updateQuery, updateValues);

    res.json({ message: 'Course updated successfully' });

  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({ message: 'Server error updating course' });
  }
});

// Delete course - PROTECTED
app.delete('/api/courses/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify the course belongs to this institute
    const [courseCheck] = await db.execute(`
      SELECT c.id, c.featured_image
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Delete course image file if exists
    const course = courseCheck[0];
    if (course.featured_image) {
      const filename = path.basename(course.featured_image);
      const filePath = path.join(coursesDir, filename);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await db.execute('DELETE FROM courses WHERE id = ?', [id]);

    res.json({ message: 'Course deleted successfully' });

  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({ message: 'Server error deleting course' });
  }
});

// ==================== PUBLIC ROUTES ====================

// Get all institutes for students to browse
app.get('/api/institutes', async (req, res) => {
  try {
    const [institutes] = await db.execute(`
      SELECT 
        i.*,
        COUNT(DISTINCT f.id) as faculty_count,
        COUNT(DISTINCT c.id) as course_count
      FROM institutes i
      LEFT JOIN faculties f ON i.id = f.institute_id
      LEFT JOIN courses c ON f.id = c.faculty_id
      WHERE i.status = 'approved' OR i.status IS NULL
      GROUP BY i.id
      ORDER BY i.name
    `);

    console.log('📊 Institutes found:', institutes.length);
    res.json(institutes);
  } catch (error) {
    console.error('Get institutes error:', error);
    res.status(500).json({ message: 'Server error fetching institutes' });
  }
});

// Get institute details with courses
app.get('/api/institutes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [institutes] = await db.execute(
      'SELECT * FROM institutes WHERE id = ?',
      [id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const institute = institutes[0];

    // Get faculties and courses for this institute
    const [facultiesWithCourses] = await db.execute(`
      SELECT 
        f.*,
        c.id as course_id,
        c.name as course_name,
        c.description as course_description,
        c.fee_amount,
        c.featured_image
      FROM faculties f
      LEFT JOIN courses c ON f.id = c.faculty_id
      WHERE f.institute_id = ?
      ORDER BY f.name, c.name
    `, [id]);

    res.json({
      ...institute,
      faculties: facultiesWithCourses
    });

  } catch (error) {
    console.error('Get institute error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get courses by faculty (public)
app.get('/api/faculties/:id/courses', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [courses] = await db.execute(
      'SELECT * FROM courses WHERE faculty_id = ?',
      [id]
    );

    res.json(courses);
  } catch (error) {
    console.error('Get faculty courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get faculty details (public)
app.get('/api/faculties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [faculties] = await db.execute(
      'SELECT * FROM faculties WHERE id = ?',
      [id]
    );

    if (faculties.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    res.json(faculties[0]);
  } catch (error) {
    console.error('Get faculty error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get featured courses for homepage
app.get('/api/courses/featured', async (req, res) => {
  try {
    const [courses] = await db.execute(`
      SELECT 
        c.id,
        c.name as course_name,
        c.description,
        c.featured_image,
        c.fee_amount,
        c.fee_currency,
        c.application_deadline,
        c.study_mode,
        f.name as faculty_name,
        i.name as institute_name,
        i.city,
        i.logo_url as institute_logo,
        co.name as country_name,
        co.currency_symbol
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      JOIN countries co ON i.country_id = co.id
      WHERE c.is_featured = 1 
        AND c.is_active = 1 
        AND (c.application_deadline IS NULL OR c.application_deadline > CURDATE())
      ORDER BY c.featured_order ASC, c.created_at DESC
      LIMIT 6
    `);

    res.json(courses);
  } catch (error) {
    console.error('Get featured courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});






// Get courses by institute (public)
app.get('/api/institutes/:id/courses', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [courses] = await db.execute(`
      SELECT 
        c.id,
        c.name,
        c.description,
        c.fee_amount,
        c.featured_image,
        f.name as faculty_name
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE f.institute_id = ?
      ORDER BY c.name
    `, [id]);

    res.json(courses);
  } catch (error) {
    console.error('Get institute courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get course by ID (public)
app.get('/api/courses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [courses] = await db.execute(`
      SELECT 
        c.*,
        f.name as faculty_name,
        i.name as institute_name,
        i.city,
        i.institution_type,
        i.logo_url as institute_logo
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      WHERE c.id = ?
    `, [id]);

    if (courses.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json(courses[0]);
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all courses (for browsing)
app.get('/api/courses', async (req, res) => {
  try {
    const [courses] = await db.execute(`
      SELECT 
        c.*,
        f.name as faculty_name,
        i.name as institute_name,
        i.city,
        i.logo_url as institute_logo
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      ORDER BY c.created_at DESC
    `);

    res.json(courses);
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update student profile
app.put('/api/students/profile', authenticateToken, async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      national_id,
      date_of_birth,
      phone,
      address,
      city,
      high_school_name,
      graduation_year
    } = req.body;

    const userId = req.user.id;

    // Check if student profile exists
    const [existingStudent] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (existingStudent.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    // Update student profile
    await db.execute(
      `UPDATE students 
       SET first_name = ?, last_name = ?, national_id = ?, date_of_birth = ?, 
           phone = ?, address = ?, city = ?, high_school_name = ?, graduation_year = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ?`,
      [
        first_name,
        last_name,
        national_id,
        date_of_birth,
        phone,
        address,
        city,
        high_school_name,
        graduation_year,
        userId
      ]
    );

    res.json({ message: 'Profile updated successfully' });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// Submit application (without transactions)
app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { course_id, subjects, documents } = req.body;
    const userId = req.user.id;

    // Get student ID
    const [students] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    
    const student_id = students[0].id;

    // Get institute ID from course
    const [courses] = await db.execute(
      `SELECT f.institute_id 
       FROM courses c 
       JOIN faculties f ON c.faculty_id = f.id 
       WHERE c.id = ?`,
      [course_id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const institute_id = courses[0].institute_id;

    // Check if application already exists
    const [existingApps] = await db.execute(
      'SELECT id FROM applications WHERE student_id = ? AND course_id = ?',
      [student_id, course_id]
    );

    if (existingApps.length > 0) {
      return res.status(400).json({ message: 'Application already submitted for this course' });
    }

    // Save application
    const [applicationResult] = await db.execute(
      `INSERT INTO applications 
       (student_id, course_id, institute_id, status, submitted_at, documents) 
       VALUES (?, ?, ?, 'submitted', CURRENT_TIMESTAMP, ?)`,
      [student_id, course_id, institute_id, JSON.stringify(documents)]
    );

    const application_id = applicationResult.insertId;

    // Save subjects
    for (const subject of subjects) {
      if (subject.subject_name && subject.grade) {
        await db.execute(
          `INSERT INTO application_subjects 
           (application_id, subject_name, grade, score) 
           VALUES (?, ?, ?, ?)`,
          [application_id, subject.subject_name, subject.grade, subject.score || null]
        );
      }
    }

    res.status(201).json({
      message: 'Application submitted successfully',
      application_id: application_id
    });

  } catch (error) {
    console.error('Application submission error:', error);
    res.status(500).json({ 
      message: 'Application submission failed',
      error: error.message 
    });
  }
});

// Get student applications
app.get('/api/students/applications', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get student ID
    const [students] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );

    if (students.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const student_id = students[0].id;

    // Get applications with course and institute details
    const [applications] = await db.execute(`
      SELECT 
        a.*,
        c.name as course_name,
        c.fee_amount,
        c.featured_image as course_image,
        i.name as institute_name,
        i.city as institute_city,
        i.logo_url as institute_logo
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN institutes i ON a.institute_id = i.id
      WHERE a.student_id = ?
      ORDER BY a.application_date DESC
    `, [student_id]);

    res.json(applications);
  } catch (error) {
    console.error('Get student applications error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ message: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/`);
  console.log(`❤️  Health check: http://localhost:${PORT}/api/health`);
  console.log(`📧 Real email verification enabled with Gmail`);
  console.log(`🖼️  Course image uploads enabled at /public/courses/`);
});