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

// ==================== VALIDATION HELPER FUNCTIONS ====================

// Check if student has already accepted an offer from another institute
const checkIfStudentHasAcceptedElsewhere = async (student_id) => {
  try {
    // Check if student has already accepted an offer from any institute
    const [acceptedOffers] = await db.execute(`
      SELECT 
        ad.*,
        i.name as institute_name,
        c.name as course_name,
        a.student_id
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      WHERE a.student_id = ?
        AND ad.decision = 'accepted'
        AND ad.is_published = TRUE
      LIMIT 1
    `, [student_id]);
    
    return acceptedOffers.length > 0 ? acceptedOffers[0] : null;
  } catch (error) {
    console.error('Check student acceptance error:', error);
    return null;
  }
};

// Check 2-course limit per institute
const checkCourseLimitPerInstitute = async (student_id, institute_id) => {
  try {
    const [existingApplications] = await db.execute(`
      SELECT COUNT(*) as count 
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE a.student_id = ? 
        AND f.institute_id = ?
        AND a.status IN ('submitted', 'under_review', 'accepted', 'waitlisted')
    `, [student_id, institute_id]);
    
    return existingApplications[0].count || 0;
  } catch (error) {
    console.error('Course limit check error:', error);
    return 0;
  }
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

// ==================== ADMIN AUTHENTICATION MIDDLEWARE ====================

const authenticateAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = jwt.verify(token, 'your_jwt_secret');
    
    const [users] = await db.execute(
      'SELECT * FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = users[0];

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Admin auth middleware error:', error);
    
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
      },
      admin: {
        stats: 'GET /api/admin/stats',
        institutes: 'GET /api/admin/institutes',
        applications: 'GET /api/admin/applications',
        users: 'GET /api/admin/users'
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

// Check if admin exists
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
    } else if (user.role === 'admin') {
      profile = { role: 'admin' };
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

// Create or update admission decision - FIXED VERSION with cross-institute prevention
app.post('/api/institutes/admission-decisions', authenticateInstitute, async (req, res) => {
  try {
    const { application_id, decision, decision_notes } = req.body;

    console.log('📝 Making admission decision:', { application_id, decision });

    // Verify the application belongs to this institute
    const [applicationCheck] = await db.execute(`
      SELECT a.id, a.student_id
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE a.id = ? AND f.institute_id = ?
    `, [application_id, req.instituteId]);

    if (applicationCheck.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const application = applicationCheck[0];
    const student_id = application.student_id;

    // ========== CHECK IF STUDENT HAS ALREADY ACCEPTED ELSEWHERE ==========
    // Only check this if the decision is "accepted"
    if (decision === 'accepted') {
      const acceptedOffer = await checkIfStudentHasAcceptedElsewhere(student_id);
      
      if (acceptedOffer) {
        console.log('❌ Cannot accept student - already accepted elsewhere:', {
          studentId: student_id,
          acceptedAtInstitute: acceptedOffer.institute_name,
          acceptedCourse: acceptedOffer.course_name
        });
        
        return res.status(400).json({
          success: false,
          message: `Cannot accept this student. They have already accepted an offer from ${acceptedOffer.institute_name}.`,
          errorType: 'student_already_accepted_elsewhere',
          acceptedInstitute: acceptedOffer.institute_name,
          acceptedCourse: acceptedOffer.course_name,
          note: 'Once a student accepts an offer from any institute, they cannot be accepted elsewhere'
        });
      }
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

// ==================== ADMIN ROUTES ====================

// Get dashboard stats for admin (FIXED - MAIN ROUTE)
app.get('/api/admin/stats', authenticateAdmin, async (req, res) => {
  try {
    console.log('📊 Fetching admin stats for user:', req.user.id);
    
    // Get all counts in a single query
    const [results] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM users) as totalUsers,
        (SELECT COUNT(*) FROM users WHERE role = 'student') as totalStudents,
        (SELECT COUNT(*) FROM users WHERE role = 'institute') as totalInstitutes,
        (SELECT COUNT(*) FROM applications) as totalApplications,
        (SELECT COUNT(*) FROM institutes WHERE status = 'pending') as pendingInstitutes,
        (SELECT COUNT(*) FROM institutes WHERE status = 'approved') as approvedInstitutes,
        (SELECT COUNT(*) FROM applications WHERE status = 'submitted') as newApplications,
        (SELECT COUNT(*) FROM applications WHERE status = 'accepted') as acceptedApplications,
        (SELECT COUNT(*) FROM courses) as totalCourses,
        (SELECT COUNT(*) FROM faculties) as totalFaculties
    `);

    const stats = results[0];
    console.log('✅ Admin stats fetched:', stats);

    // Recent activities
    const [recentActivities] = await db.execute(`
      (SELECT 
        'institute_registration' as type, 
        i.name as title, 
        i.created_at as date,
        i.id as entity_id,
        'institute' as entity_type
       FROM institutes i 
       ORDER BY i.created_at DESC 
       LIMIT 5)
      UNION ALL
      (SELECT 
        'application_submission' as type, 
        CONCAT(s.first_name, ' ', s.last_name, ' applied for ', c.name) as title, 
        a.created_at as date,
        a.id as entity_id,
        'application' as entity_type
       FROM applications a 
       JOIN courses c ON a.course_id = c.id 
       JOIN students s ON a.student_id = s.id
       ORDER BY a.created_at DESC 
       LIMIT 5)
      UNION ALL
      (SELECT 
        'user_registration' as type, 
        CONCAT('New ', u.role, ' - ', u.email) as title, 
        u.created_at as date,
        u.id as entity_id,
        'user' as entity_type
       FROM users u 
       WHERE u.role IN ('student', 'institute')
       ORDER BY u.created_at DESC 
       LIMIT 5)
      ORDER BY date DESC 
      LIMIT 15
    `);

    console.log(`📈 Found ${recentActivities.length} recent activities`);

    res.json({
      stats: {
        totalUsers: stats.totalUsers || 0,
        totalStudents: stats.totalStudents || 0,
        totalInstitutes: stats.totalInstitutes || 0,
        totalApplications: stats.totalApplications || 0,
        pendingInstitutes: stats.pendingInstitutes || 0,
        approvedInstitutes: stats.approvedInstitutes || 0,
        newApplications: stats.newApplications || 0,
        acceptedApplications: stats.acceptedApplications || 0,
        totalCourses: stats.totalCourses || 0,
        totalFaculties: stats.totalFaculties || 0
      },
      recentActivities
    });

  } catch (error) {
    console.error('❌ Get admin stats error:', error);
    
    // Return fallback stats
    res.json({
      stats: {
        totalUsers: 0,
        totalStudents: 0,
        totalInstitutes: 0,
        totalApplications: 0,
        pendingInstitutes: 0,
        approvedInstitutes: 0,
        newApplications: 0,
        acceptedApplications: 0,
        totalCourses: 0,
        totalFaculties: 0
      },
      recentActivities: []
    });
  }
});

// Get dashboard stats (simplified)
app.get('/api/admin/stats/simple', authenticateAdmin, async (req, res) => {
  try {
    const [stats] = await db.execute(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'student') as totalStudents,
        (SELECT COUNT(*) FROM users WHERE role = 'institute') as totalInstitutes,
        (SELECT COUNT(*) FROM users) as totalUsers,
        (SELECT COUNT(*) FROM applications) as totalApplications,
        (SELECT COUNT(*) FROM institutes WHERE status = 'pending') as pendingInstitutes
    `);

    res.json(stats[0]);
  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({ message: 'Server error fetching admin stats' });
  }
});

// Get all institutes with pagination and filtering
app.get('/api/admin/institutes', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        i.*,
        u.email,
        u.created_at as user_created_at,
        COUNT(DISTINCT f.id) as faculty_count,
        COUNT(DISTINCT c.id) as course_count
      FROM institutes i
      JOIN users u ON i.user_id = u.id
      LEFT JOIN faculties f ON i.id = f.institute_id
      LEFT JOIN courses c ON f.id = c.faculty_id
    `;
    
    let countQuery = `SELECT COUNT(*) as total FROM institutes i JOIN users u ON i.user_id = u.id`;
    let queryParams = [];
    let whereConditions = [];

    if (status) {
      whereConditions.push('i.status = ?');
      queryParams.push(status);
    }

    if (search) {
      whereConditions.push('(i.name LIKE ? OR u.email LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    if (whereConditions.length > 0) {
      const whereClause = ' WHERE ' + whereConditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ` GROUP BY i.id ORDER BY i.created_at DESC LIMIT ? OFFSET ?`;
    queryParams.push(parseInt(limit), offset);

    const [institutes] = await db.execute(query, queryParams);
    const [countResult] = await db.execute(countQuery, queryParams.slice(0, -2));
    const total = countResult[0].total;

    res.json({
      institutes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get institutes admin error:', error);
    res.status(500).json({ message: 'Server error fetching institutes' });
  }
});

// Get institute details for admin
app.get('/api/admin/institutes/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [institutes] = await db.execute(`
      SELECT 
        i.*,
        u.email,
        u.created_at as user_created_at
      FROM institutes i
      JOIN users u ON i.user_id = u.id
      WHERE i.id = ?
    `, [id]);

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const institute = institutes[0];

    // Get faculties and courses count
    const [stats] = await db.execute(`
      SELECT 
        COUNT(DISTINCT f.id) as faculty_count,
        COUNT(DISTINCT c.id) as course_count,
        COUNT(DISTINCT a.id) as application_count
      FROM institutes i
      LEFT JOIN faculties f ON i.id = f.institute_id
      LEFT JOIN courses c ON f.id = c.faculty_id
      LEFT JOIN applications a ON i.id = a.institute_id
      WHERE i.id = ?
    `, [id]);

    res.json({
      ...institute,
      stats: stats[0]
    });
  } catch (error) {
    console.error('Get institute admin error:', error);
    res.status(500).json({ message: 'Server error fetching institute' });
  }
});

// Update institute status (approve/reject)
app.put('/api/admin/institutes/:id/status', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;

    if (!status || !['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Valid status is required' });
    }

    const [institutes] = await db.execute(
      'SELECT id FROM institutes WHERE id = ?',
      [id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    await db.execute(
      'UPDATE institutes SET status = ?, admin_notes = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, admin_notes, id]
    );

    // If approved, send notification email
    if (status === 'approved') {
      const [instituteData] = await db.execute(`
        SELECT i.name, u.email 
        FROM institutes i 
        JOIN users u ON i.user_id = u.id 
        WHERE i.id = ?
      `, [id]);

      if (instituteData.length > 0) {
        const institute = instituteData[0];
        
        const mailOptions = {
          from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
          to: institute.email,
          subject: '🎉 Your Institute Has Been Approved!',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #007bff;">Congratulations! Your Institute Has Been Approved</h2>
              <p>Dear ${institute.name},</p>
              <p>We are pleased to inform you that your institute <strong>${institute.name}</strong> has been approved on Career Portal Lesotho.</p>
              <p>You can now:</p>
              <ul>
                <li>Add faculties and courses</li>
                <li>Receive student applications</li>
                <li>Manage admission decisions</li>
                <li>Appear in search results for students</li>
              </ul>
              <p>Login to your account to get started: <a href="http://localhost:5173/login">http://localhost:5173/login</a></p>
              <hr>
              <p style="color: #6b7280; font-size: 14px;">
                Career Portal Lesotho Team<br>
                Connecting students with education opportunities
              </p>
            </div>
          `
        };

        try {
          await transporter.sendMail(mailOptions);
          console.log('📧 Approval email sent to:', institute.email);
        } catch (emailError) {
          console.error('Failed to send approval email:', emailError);
        }
      }
    }

    res.json({ message: `Institute ${status} successfully` });
  } catch (error) {
    console.error('Update institute status error:', error);
    res.status(500).json({ message: 'Server error updating institute status' });
  }
});

// Get all applications for admin
app.get('/api/admin/applications', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, institute_id } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        a.*,
        c.name as course_name,
        i.name as institute_name,
        CONCAT(s.first_name, ' ', s.last_name) as student_name,
        u.email as student_email
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN institutes i ON a.institute_id = i.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
    `;
    
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN institutes i ON a.institute_id = i.id
    `;
    
    let queryParams = [];
    let whereConditions = [];

    if (status) {
      whereConditions.push('a.status = ?');
      queryParams.push(status);
    }

    if (institute_id) {
      whereConditions.push('a.institute_id = ?');
      queryParams.push(institute_id);
    }

    if (whereConditions.length > 0) {
      const whereClause = ' WHERE ' + whereConditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ` ORDER BY a.created_at DESC LIMIT ? OFFSET ?`;
    queryParams.push(parseInt(limit), offset);

    const [applications] = await db.execute(query, queryParams);
    const [countResult] = await db.execute(countQuery, queryParams.slice(0, -2));
    const total = countResult[0].total;

    res.json({
      applications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get applications admin error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
});

// Get all users for admin
app.get('/api/admin/users', authenticateAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        u.*,
        s.first_name,
        s.last_name,
        i.name as institute_name
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN institutes i ON u.id = i.user_id
    `;
    
    let countQuery = `SELECT COUNT(*) as total FROM users u`;
    let queryParams = [];
    let whereConditions = [];

    if (role) {
      whereConditions.push('u.role = ?');
      queryParams.push(role);
    }

    if (search) {
      whereConditions.push('(u.email LIKE ? OR s.first_name LIKE ? OR s.last_name LIKE ? OR i.name LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (whereConditions.length > 0) {
      const whereClause = ' WHERE ' + whereConditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ` ORDER BY u.created_at DESC LIMIT ? OFFSET ?`;
    queryParams.push(parseInt(limit), offset);

    const [users] = await db.execute(query, queryParams);
    const [countResult] = await db.execute(countQuery, queryParams.slice(0, -2));
    const total = countResult[0].total;

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users admin error:', error);
    res.status(500).json({ message: 'Server error fetching users' });
  }
});

// ==================== ADDITIONAL ADMIN ROUTES ====================

// Get specific user for admin
app.get('/api/admin/users/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [users] = await db.execute(`
      SELECT 
        u.*,
        s.first_name,
        s.last_name,
        s.national_id,
        s.date_of_birth,
        s.phone,
        s.address,
        s.city,
        s.high_school_name,
        s.graduation_year,
        s.profile_picture,
        i.name as institute_name,
        i.id as institute_id
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN institutes i ON u.id = i.user_id
      WHERE u.id = ?
    `, [id]);

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('Get user admin error:', error);
    res.status(500).json({ message: 'Server error fetching user' });
  }
});

// Update user verification status
app.put('/api/admin/users/:id/verify', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_verified } = req.body;

    if (typeof is_verified !== 'boolean') {
      return res.status(400).json({ message: 'is_verified must be a boolean' });
    }

    const [users] = await db.execute(
      'SELECT id, email FROM users WHERE id = ?',
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await db.execute(
      'UPDATE users SET is_verified = ? WHERE id = ?',
      [is_verified, id]
    );

    // Send email notification
    const user = users[0];
    if (user.email) {
      const mailOptions = {
        from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
        to: user.email,
        subject: is_verified ? '✅ Account Verified' : '❌ Account Verification Revoked',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${is_verified ? '#007bff' : '#ff4444'}">
              ${is_verified ? 'Account Verified' : 'Account Verification Revoked'}
            </h2>
            <p>Dear User,</p>
            <p>Your account status has been updated:</p>
            <p><strong>${is_verified ? '✅ Your account has been verified!' : '❌ Your account verification has been revoked.'}</strong></p>
            <p>${is_verified 
              ? 'You can now fully access all features of the Career Portal Lesotho.'
              : 'You may experience limited access to certain features.'
            }</p>
            <p>If you believe this is a mistake, please contact support.</p>
            <hr>
            <p style="color: #6b7280; font-size: 14px;">
              Career Portal Lesotho Team<br>
              Connecting students with education opportunities
            </p>
          </div>
        `
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log(`📧 Verification status email sent to: ${user.email}`);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
      }
    }

    res.json({ 
      message: is_verified ? 'User verified successfully' : 'User verification revoked'
    });
  } catch (error) {
    console.error('Update user verification error:', error);
    res.status(500).json({ message: 'Server error updating user verification' });
  }
});

// Delete user
app.delete('/api/admin/users/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const [users] = await db.execute(
      'SELECT id, email, role FROM users WHERE id = ?',
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];

    // Don't allow deleting admin accounts
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete admin accounts' });
    }

    // Get user's institute if they're an institute
    let instituteId = null;
    if (user.role === 'institute') {
      const [institutes] = await db.execute(
        'SELECT id FROM institutes WHERE user_id = ?',
        [id]
      );
      if (institutes.length > 0) {
        instituteId = institutes[0].id;
      }
    }

    try {
      // Delete based on role
      if (user.role === 'student') {
        // Get student ID to delete related records
        const [students] = await db.execute(
          'SELECT id FROM students WHERE user_id = ?',
          [id]
        );
        
        if (students.length > 0) {
          const studentId = students[0].id;
          
          // Delete related records without transaction
          await db.execute('DELETE FROM application_subjects WHERE application_id IN (SELECT id FROM applications WHERE student_id = ?)', [studentId]);
          await db.execute('DELETE FROM applications WHERE student_id = ?', [studentId]);
          await db.execute('DELETE FROM students WHERE user_id = ?', [id]);
        }
      } else if (user.role === 'institute' && instituteId) {
        // Delete institute-related records
        // First delete courses (to handle foreign key constraints)
        await db.execute('DELETE FROM courses WHERE faculty_id IN (SELECT id FROM faculties WHERE institute_id = ?)', [instituteId]);
        await db.execute('DELETE FROM faculties WHERE institute_id = ?', [instituteId]);
        await db.execute('DELETE FROM applications WHERE institute_id = ?', [instituteId]);
        await db.execute('DELETE FROM institutes WHERE user_id = ?', [id]);
      }

      // Finally delete the user
      await db.execute('DELETE FROM users WHERE id = ?', [id]);

      res.json({ message: 'User deleted successfully' });

    } catch (error) {
      console.error('Delete operation error:', error);
      throw error;
    }

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ 
      message: 'Server error deleting user',
      error: error.message 
    });
  }
});

// Get specific institute for admin
app.get('/api/admin/institutes/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [institutes] = await db.execute(`
      SELECT 
        i.*,
        u.email,
        u.created_at as user_created_at,
        u.is_verified
      FROM institutes i
      JOIN users u ON i.user_id = u.id
      WHERE i.id = ?
    `, [id]);

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const institute = institutes[0];

    // Get additional stats
    const [stats] = await db.execute(`
      SELECT 
        COUNT(DISTINCT f.id) as faculty_count,
        COUNT(DISTINCT c.id) as course_count,
        COUNT(DISTINCT a.id) as application_count
      FROM institutes i
      LEFT JOIN faculties f ON i.id = f.institute_id
      LEFT JOIN courses c ON f.id = c.faculty_id
      LEFT JOIN applications a ON i.id = a.institute_id
      WHERE i.id = ?
    `, [id]);

    res.json({
      ...institute,
      stats: stats[0]
    });
  } catch (error) {
    console.error('Get institute admin error:', error);
    res.status(500).json({ message: 'Server error fetching institute' });
  }
});

// Approve institute
app.put('/api/admin/institutes/:id/approve', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [institutes] = await db.execute(
      'SELECT id FROM institutes WHERE id = ?',
      [id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    await db.execute(
      'UPDATE institutes SET status = "approved", approved_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    // Get institute info for email
    const [instituteData] = await db.execute(`
      SELECT i.name, u.email 
      FROM institutes i 
      JOIN users u ON i.user_id = u.id 
      WHERE i.id = ?
    `, [id]);

    if (instituteData.length > 0) {
      const institute = instituteData[0];
      
      const mailOptions = {
        from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
        to: institute.email,
        subject: '🎉 Your Institute Has Been Approved!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #007bff;">Congratulations! Your Institute Has Been Approved</h2>
            <p>Dear ${institute.name},</p>
            <p>We are pleased to inform you that your institute <strong>${institute.name}</strong> has been approved on Career Portal Lesotho.</p>
            <p>You can now:</p>
            <ul>
              <li>Add faculties and courses</li>
              <li>Receive student applications</li>
              <li>Manage admission decisions</li>
              <li>Appear in search results for students</li>
            </ul>
            <p>Login to your account to get started: <a href="http://localhost:5173/login">http://localhost:5173/login</a></p>
            <hr>
            <p style="color: #6b7280; font-size: 14px;">
              Career Portal Lesotho Team<br>
              Connecting students with education opportunities
            </p>
          </div>
        `
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log('📧 Approval email sent to:', institute.email);
      } catch (emailError) {
        console.error('Failed to send approval email:', emailError);
      }
    }

    res.json({ message: 'Institute approved successfully' });
  } catch (error) {
    console.error('Approve institute error:', error);
    res.status(500).json({ message: 'Server error approving institute' });
  }
});

// Reject institute
app.put('/api/admin/institutes/:id/reject', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;

    const [institutes] = await db.execute(
      'SELECT id FROM institutes WHERE id = ?',
      [id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    await db.execute(
      'UPDATE institutes SET status = "rejected", admin_notes = ?, approved_at = CURRENT_TIMESTAMP WHERE id = ?',
      [admin_notes || 'Rejected by admin', id]
    );

    // Get institute info for email
    const [instituteData] = await db.execute(`
      SELECT i.name, u.email 
      FROM institutes i 
      JOIN users u ON i.user_id = u.id 
      WHERE i.id = ?
    `, [id]);

    if (instituteData.length > 0) {
      const institute = instituteData[0];
      
      const mailOptions = {
        from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
        to: institute.email,
        subject: '❌ Institute Application Rejected',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ff4444;">Institute Application Status</h2>
            <p>Dear ${institute.name},</p>
            <p>We regret to inform you that your institute application for <strong>${institute.name}</strong> has been rejected.</p>
            <p>Reason: ${admin_notes || 'Does not meet our criteria at this time.'}</p>
            <p>If you believe this is a mistake or would like more information, please contact our support team.</p>
            <hr>
            <p style="color: #6b7280; font-size: 14px;">
              Career Portal Lesotho Team<br>
              Connecting students with education opportunities
            </p>
          </div>
        `
      };

      try {
        await transporter.sendMail(mailOptions);
        console.log('📧 Rejection email sent to:', institute.email);
      } catch (emailError) {
        console.error('Failed to send rejection email:', emailError);
      }
    }

    res.json({ message: 'Institute rejected successfully' });
  } catch (error) {
    console.error('Reject institute error:', error);
    res.status(500).json({ message: 'Server error rejecting institute' });
  }
});

// Delete institute
app.delete('/api/admin/institutes/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if institute exists
    const [institutes] = await db.execute(
      'SELECT id, user_id FROM institutes WHERE id = ?',
      [id]
    );

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const institute = institutes[0];

    try {
      // Get all faculties for this institute
      const [faculties] = await db.execute(
        'SELECT id FROM faculties WHERE institute_id = ?',
        [id]
      );

      // Delete courses for each faculty
      for (const faculty of faculties) {
        // Get courses with images to delete files
        const [courses] = await db.execute(
          'SELECT id, featured_image FROM courses WHERE faculty_id = ?',
          [faculty.id]
        );

        // Delete course image files
        for (const course of courses) {
          if (course.featured_image) {
            const filename = path.basename(course.featured_image);
            const filePath = path.join(coursesDir, filename);
            
            if (fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }
          }
        }

        await db.execute('DELETE FROM courses WHERE faculty_id = ?', [faculty.id]);
      }

      // Delete faculties
      await db.execute('DELETE FROM faculties WHERE institute_id = ?', [id]);

      // Delete applications for this institute
      await db.execute('DELETE FROM applications WHERE institute_id = ?', [id]);

      // Delete the institute
      await db.execute('DELETE FROM institutes WHERE id = ?', [id]);

      // Delete the user
      await db.execute('DELETE FROM users WHERE id = ?', [institute.user_id]);

      res.json({ message: 'Institute deleted successfully' });

    } catch (error) {
      console.error('Delete operation error:', error);
      throw error;
    }

  } catch (error) {
    console.error('Delete institute error:', error);
    res.status(500).json({ 
      message: 'Server error deleting institute',
      error: error.message 
    });
  }
});

// Get all applications for admin (simple version)
app.get('/api/admin/applications/simple', authenticateAdmin, async (req, res) => {
  try {
    const [applications] = await db.execute(`
      SELECT 
        a.*,
        c.name as course_name,
        i.name as institute_name,
        CONCAT(s.first_name, ' ', s.last_name) as student_name,
        u.email as student_email
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN institutes i ON a.institute_id = i.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 100
    `);

    res.json(applications);
  } catch (error) {
    console.error('Get applications admin error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
});

// ADMIN: Get all admission decisions
app.get('/api/admin/admission-decisions', authenticateAdmin, async (req, res) => {
  try {
    console.log('📋 Admin fetching all admission decisions');
    
    const [decisions] = await db.execute(`
      SELECT 
        ad.*,
        a.id as application_id,
        a.student_id,
        a.course_id,
        a.status as application_status,
        s.first_name,
        s.last_name,
        u.email as student_email,
        c.name as course_name,
        i.name as institute_name,
        i.id as institute_id,
        CONCAT(s.first_name, ' ', s.last_name) as student_name,
        ad.created_at as decision_date,
        ad.published_at
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      WHERE ad.decision IN ('accepted', 'rejected', 'waitlisted')
      ORDER BY ad.created_at DESC
    `);

    console.log(`✅ Admin found ${decisions.length} admission decisions`);
    
    res.json(decisions);
    
  } catch (error) {
    console.error('❌ Admin get admission decisions error:', error);
    res.status(500).json({ 
      message: 'Server error fetching admission decisions',
      error: error.message 
    });
  }
});

// ADMIN: Publish decisions
app.post('/api/admin/admission-decisions/publish', authenticateAdmin, async (req, res) => {
  try {
    const { decision_ids } = req.body;

    console.log('📤 Admin publishing decisions:', decision_ids);

    if (!decision_ids || !Array.isArray(decision_ids) || decision_ids.length === 0) {
      return res.status(400).json({ message: 'Decision IDs are required' });
    }

    // Verify decisions exist and are not already published
    const placeholders = decision_ids.map(() => '?').join(',');
    const [decisionsCheck] = await db.execute(`
      SELECT ad.id, ad.is_published, ad.decision
      FROM admission_decisions ad
      WHERE ad.id IN (${placeholders}) 
      AND ad.decision IN ('accepted', 'rejected', 'waitlisted')
      AND ad.is_published = FALSE
    `, decision_ids);

    if (decisionsCheck.length === 0) {
      return res.status(400).json({ 
        message: 'No valid decisions found to publish. Ensure they are not already published and have valid decisions (accepted/rejected/waitlisted).' 
      });
    }

    if (decisionsCheck.length !== decision_ids.length) {
      console.log(`⚠️ Some decisions not valid. Found ${decisionsCheck.length} valid out of ${decision_ids.length}`);
    }

    const validDecisionIds = decisionsCheck.map(d => d.id);

    // Publish decisions
    const validPlaceholders = validDecisionIds.map(() => '?').join(',');
    const [updateResult] = await db.execute(`
      UPDATE admission_decisions 
      SET is_published = TRUE, published_at = CURRENT_TIMESTAMP 
      WHERE id IN (${validPlaceholders})
    `, validDecisionIds);

    console.log(`✅ Admin published ${updateResult.affectedRows} decision(s)`);

    // Send notification emails to students
    const [decisionsWithStudents] = await db.execute(`
      SELECT 
        ad.id as decision_id,
        ad.decision,
        c.name as course_name,
        i.name as institute_name,
        s.first_name,
        s.last_name,
        u.email as student_email
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN courses c ON a.course_id = c.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      WHERE ad.id IN (${validPlaceholders})
    `, validDecisionIds);

    // Send emails to students
    for (const decision of decisionsWithStudents) {
      try {
        let decisionText = '';
        let decisionColor = '';
        let decisionIcon = '';
        
        switch(decision.decision) {
          case 'accepted':
            decisionText = 'Accepted';
            decisionColor = '#28a745';
            decisionIcon = '✅';
            break;
          case 'rejected':
            decisionText = 'Not Accepted';
            decisionColor = '#dc3545';
            decisionIcon = '❌';
            break;
          case 'waitlisted':
            decisionText = 'Waitlisted';
            decisionColor = '#ffc107';
            decisionIcon = '⏳';
            break;
        }

        const mailOptions = {
          from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
          to: decision.student_email,
          subject: `${decisionIcon} Admission Decision - ${decision.institute_name}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="text-align: center; padding: 20px 0; border-bottom: 3px solid ${decisionColor};">
                <h1 style="color: ${decisionColor}; margin-bottom: 10px;">${decisionIcon} Admission Decision</h1>
                <p style="color: #666; font-size: 18px;">${decision.institute_name}</p>
              </div>
              
              <div style="padding: 30px 20px;">
                <p>Dear ${decision.first_name} ${decision.last_name},</p>
                
                <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin: 20px 0; border-left: 4px solid ${decisionColor};">
                  <h2 style="color: #333; margin-top: 0;">Your application for <strong>${decision.course_name}</strong> has been reviewed.</h2>
                  
                  <div style="display: inline-block; padding: 10px 20px; background-color: ${decisionColor}; color: white; border-radius: 6px; font-weight: bold; font-size: 18px;">
                    ${decisionText}
                  </div>
                  
                  <p style="margin-top: 20px;">
                    ${decision.decision === 'accepted' 
                      ? 'Congratulations! You have been accepted into the program. Please check your student portal for next steps.' 
                      : decision.decision === 'waitlisted' 
                        ? 'Your application has been placed on a waitlist. We will contact you if a seat becomes available.' 
                        : 'Thank you for your application. Unfortunately, we cannot offer you admission at this time.'}
                  </p>
                </div>
                
                <div style="border: 1px solid #e0e0e0; border-radius: 6px; padding: 15px; margin: 20px 0;">
                  <h3 style="color: #333; margin-top: 0;">Application Details</h3>
                  <table style="width: 100%;">
                    <tr>
                      <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Course:</strong></td>
                      <td style="padding: 8px 0; color: #333;">${decision.course_name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;"><strong>Institute:</strong></td>
                      <td style="padding: 8px 0; color: #333;">${decision.institute_name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;"><strong>Status:</strong></td>
                      <td style="padding: 8px 0; color: #333;">
                        <span style="padding: 4px 8px; border-radius: 4px; background-color: ${decisionColor}; color: white; font-weight: bold;">
                          ${decisionText}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666;"><strong>Date Published:</strong></td>
                      <td style="padding: 8px 0; color: #333;">${new Date().toLocaleDateString()}</td>
                    </tr>
                  </table>
                </div>
                
                <p>You can view this decision and all your applications by logging into your student portal:</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="http://localhost:5173/student/applications" 
                     style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                    View My Applications
                  </a>
                </div>
              </div>
              
              <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 30px; text-align: center;">
                <p style="color: #666; margin: 0; font-size: 14px;">
                  This is an automated message. Please do not reply to this email.<br>
                  Career Portal Lesotho • Connecting students with education opportunities
                </p>
              </div>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Decision email sent to student: ${decision.student_email}`);
      } catch (emailError) {
        console.error(`Failed to send email to ${decision.student_email}:`, emailError);
      }
    }

    res.json({ 
      message: `Successfully published ${updateResult.affectedRows} decision(s)`,
      publishedCount: updateResult.affectedRows,
      emailSentCount: decisionsWithStudents.length
    });

  } catch (error) {
    console.error('❌ Admin publish decisions error:', error);
    res.status(500).json({ 
      message: 'Server error publishing decisions',
      error: error.message 
    });
  }
});

// Get all users for admin (simple version)
app.get('/api/admin/users/simple', authenticateAdmin, async (req, res) => {
  try {
    const [users] = await db.execute(`
      SELECT 
        u.*,
        s.first_name,
        s.last_name,
        i.name as institute_name
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      LEFT JOIN institutes i ON u.id = i.user_id
      ORDER BY u.created_at DESC
      LIMIT 100
    `);

    res.json(users);
  } catch (error) {
    console.error('Get users admin error:', error);
    res.status(500).json({ message: 'Server error fetching users' });
  }
});

// Get all institutes for admin (simple version)
app.get('/api/admin/institutes/simple', authenticateAdmin, async (req, res) => {
  try {
    const [institutes] = await db.execute(`
      SELECT 
        i.*,
        u.email,
        u.created_at as user_created_at
      FROM institutes i
      JOIN users u ON i.user_id = u.id
      ORDER BY i.created_at DESC
      LIMIT 100
    `);

    res.json(institutes);
  } catch (error) {
    console.error('Get institutes admin error:', error);
    res.status(500).json({ message: 'Server error fetching institutes' });
  }
});

// ==================== ADMIN INSTITUTE MANAGEMENT ROUTES ====================

// Admin: Get detailed institute info
app.get('/api/admin/institutes/:id/detailed', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Get basic institute info
    const [institutes] = await db.execute(`
      SELECT 
        i.*,
        u.email,
        u.created_at as user_created_at,
        u.is_verified as user_verified
      FROM institutes i
      JOIN users u ON i.user_id = u.id
      WHERE i.id = ?
    `, [id]);

    if (institutes.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const institute = institutes[0];

    // Get faculties with course counts
    const [faculties] = await db.execute(`
      SELECT 
        f.*,
        COUNT(c.id) as course_count
      FROM faculties f
      LEFT JOIN courses c ON f.id = c.faculty_id
      WHERE f.institute_id = ?
      GROUP BY f.id
      ORDER BY f.name
    `, [id]);

    // Get all courses with faculty names
    const [courses] = await db.execute(`
      SELECT 
        c.*,
        f.name as faculty_name
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE f.institute_id = ?
      ORDER BY c.name
    `, [id]);

    // Get recent applications
    const [recentApplications] = await db.execute(`
      SELECT 
        a.*,
        c.name as course_name,
        s.first_name,
        s.last_name,
        u.email as student_email,
        CONCAT(s.first_name, ' ', s.last_name) as student_name
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE f.institute_id = ?
      ORDER BY a.created_at DESC
      LIMIT 20
    `, [id]);

    // Get statistics
    const [stats] = await db.execute(`
      SELECT 
        COUNT(DISTINCT f.id) as total_faculties,
        COUNT(DISTINCT c.id) as total_courses,
        COUNT(DISTINCT a.id) as total_applications,
        SUM(CASE WHEN a.status = 'submitted' THEN 1 ELSE 0 END) as pending_applications,
        SUM(CASE WHEN a.status = 'accepted' THEN 1 ELSE 0 END) as accepted_applications,
        SUM(CASE WHEN a.status = 'rejected' THEN 1 ELSE 0 END) as rejected_applications
      FROM institutes i
      LEFT JOIN faculties f ON i.id = f.institute_id
      LEFT JOIN courses c ON f.id = c.faculty_id
      LEFT JOIN applications a ON i.id = a.institute_id
      WHERE i.id = ?
    `, [id]);

    // Get admission decisions statistics
    const [admissionStats] = await db.execute(`
      SELECT 
        COUNT(DISTINCT ad.id) as total_decisions,
        SUM(CASE WHEN ad.decision = 'accepted' THEN 1 ELSE 0 END) as accepted_decisions,
        SUM(CASE WHEN ad.decision = 'rejected' THEN 1 ELSE 0 END) as rejected_decisions,
        SUM(CASE WHEN ad.is_published = 1 THEN 1 ELSE 0 END) as published_decisions
      FROM admission_decisions ad
      JOIN applications a ON ad.application_id = a.id
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE f.institute_id = ?
    `, [id]);

    res.json({
      institute,
      faculties,
      courses,
      recentApplications,
      stats: stats[0],
      admissionStats: admissionStats[0]
    });

  } catch (error) {
    console.error('Get detailed institute error:', error);
    res.status(500).json({ message: 'Server error fetching institute details' });
  }
});

// Admin: Add faculty to institute
app.post('/api/admin/institutes/:id/faculties', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Faculty name is required' });
    }

    console.log('📝 Admin adding faculty for institute:', id);

    // Check if institute exists
    const [instituteCheck] = await db.execute(
      'SELECT id FROM institutes WHERE id = ?',
      [id]
    );

    if (instituteCheck.length === 0) {
      return res.status(404).json({ message: 'Institute not found' });
    }

    const [result] = await db.execute(
      'INSERT INTO faculties (institute_id, name, description) VALUES (?, ?, ?)',
      [id, name, description]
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

// Admin: Update faculty
app.put('/api/admin/faculties/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Faculty name is required' });
    }

    // Check if faculty exists
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ?',
      [id]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    await db.execute(
      'UPDATE faculties SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, description, id]
    );

    res.json({ message: 'Faculty updated successfully' });

  } catch (error) {
    console.error('Update faculty error:', error);
    res.status(500).json({ message: 'Server error updating faculty' });
  }
});

// Admin: Delete faculty
app.delete('/api/admin/faculties/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if faculty exists
    const [facultyCheck] = await db.execute(
      'SELECT id FROM faculties WHERE id = ?',
      [id]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
    }

    // First, get all courses to delete their images
    const [courses] = await db.execute(
      'SELECT id, featured_image FROM courses WHERE faculty_id = ?',
      [id]
    );

    // Delete course image files
    for (const course of courses) {
      if (course.featured_image) {
        const filename = path.basename(course.featured_image);
        const filePath = path.join(coursesDir, filename);
        
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    }

    // Delete courses (due to foreign key constraints)
    await db.execute('DELETE FROM courses WHERE faculty_id = ?', [id]);

    // Delete the faculty
    await db.execute('DELETE FROM faculties WHERE id = ?', [id]);

    res.json({ message: 'Faculty and associated courses deleted successfully' });

  } catch (error) {
    console.error('Delete faculty error:', error);
    res.status(500).json({ message: 'Server error deleting faculty' });
  }
});

// Admin: Add course
app.post('/api/admin/institutes/courses', authenticateAdmin, courseImageUpload.single('featured_image'), async (req, res) => {
  try {
    const { faculty_id, name, description, fee_amount, seats_available } = req.body;

    if (!faculty_id || !name) {
      return res.status(400).json({ message: 'Faculty and course name are required' });
    }

    // Check if faculty exists
    const [facultyCheck] = await db.execute(
      'SELECT id, institute_id FROM faculties WHERE id = ?',
      [faculty_id]
    );

    if (facultyCheck.length === 0) {
      return res.status(404).json({ message: 'Faculty not found' });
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

// Admin: Update course
app.put('/api/admin/courses/:id', authenticateAdmin, courseImageUpload.single('featured_image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, fee_amount, seats_available, faculty_id } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Course name is required' });
    }

    // Check if course exists
    const [courseCheck] = await db.execute(
      'SELECT id, featured_image FROM courses WHERE id = ?',
      [id]
    );

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const currentCourse = courseCheck[0];

    // Handle course image update
    let updateFields = ['name = ?', 'description = ?', 'fee_amount = ?', 'seats_available = ?'];
    let updateValues = [name, description, fee_amount, seats_available];

    // If faculty_id is provided, update it
    if (faculty_id) {
      updateFields.push('faculty_id = ?');
      updateValues.push(faculty_id);
    }

    if (req.file) {
      // Delete old image if exists
      if (currentCourse.featured_image) {
        const oldFilename = path.basename(currentCourse.featured_image);
        const oldFilePath = path.join(coursesDir, oldFilename);
        
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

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

// Admin: Delete course
app.delete('/api/admin/courses/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if course exists
    const [courseCheck] = await db.execute(
      'SELECT id, featured_image FROM courses WHERE id = ?',
      [id]
    );

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const course = courseCheck[0];

    // Delete course image file if exists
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

// Update user role (admin only)
app.put('/api/admin/users/:id/role', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['student', 'institute', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const [users] = await db.execute(
      'SELECT id, email, role FROM users WHERE id = ?',
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = users[0];

    // Don't allow changing role of existing admin accounts
    if (user.role === 'admin' && role !== 'admin') {
      return res.status(400).json({ message: 'Cannot change role of admin accounts' });
    }

    await db.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );

    // If changing from institute to another role, delete the institute profile
    if (user.role === 'institute' && role !== 'institute') {
      await db.execute(
        'DELETE FROM institutes WHERE user_id = ?',
        [id]
      );
    }

    // If changing from student to another role, delete the student profile
    if (user.role === 'student' && role !== 'student') {
      await db.execute(
        'DELETE FROM students WHERE user_id = ?',
        [id]
      );
    }

    res.json({ message: 'User role updated successfully' });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ message: 'Server error updating user role' });
  }
});

// ==================== FORCE CREATE ADMIN USER ====================

// Create admin user if not exists (manual endpoint for initial setup)
app.post('/api/admin/create-admin', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Check if admin already exists
    const [existingAdmin] = await db.execute(
      'SELECT id FROM users WHERE email = ? AND role = "admin"',
      [email]
    );

    if (existingAdmin.length > 0) {
      return res.status(400).json({ message: 'Admin user already exists' });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create admin user
    const [result] = await db.execute(
      'INSERT INTO users (email, password, role, is_verified) VALUES (?, ?, "admin", TRUE)',
      [email, hashedPassword]
    );

    console.log(`✅ Admin user created: ${email}`);
    
    res.status(201).json({ 
      message: 'Admin user created successfully',
      adminId: result.insertId
    });

  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({ message: 'Server error creating admin user' });
  }
});

// Add this route in your server.js file, ideally with the other admin routes
app.post('/api/admin/create-institute', authenticateAdmin, async (req, res) => {
  try {
    const {
      email,
      password,
      institute_name,
      description,
      address,
      city,
      phone,
      website,
      institution_type,
      established_year,
      status,
      is_verified
    } = req.body;

    // Validation
    if (!email || !password || !institute_name) {
      return res.status(400).json({ message: 'Email, password, and institute name are required' });
    }

    // Check if user already exists
    const [existingUser] = await db.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password for storage
    const hashedPassword = await hashPassword(password);

    // Create user with institute role
    const [userResult] = await db.execute(
      'INSERT INTO users (email, password, role, is_verified) VALUES (?, ?, "institute", ?)',
      [email, hashedPassword, is_verified || true]
    );

    const userId = userResult.insertId;

    // Create institute profile
    const [instituteResult] = await db.execute(
      `INSERT INTO institutes (
        user_id, name, description, address, city, phone, email, 
        website, institution_type, established_year, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, institute_name, description, address, city, phone, email,
        website, institution_type, established_year, status || 'pending'
      ]
    );

    const instituteId = instituteResult.insertId;

    // If status is approved, set approved timestamp
    if (status === 'approved') {
      await db.execute(
        'UPDATE institutes SET approved_at = CURRENT_TIMESTAMP WHERE id = ?',
        [instituteId]
      );
    }

    console.log(`✅ Admin created institute: ${institute_name} (ID: ${instituteId})`);

    // Send email to the institute with login credentials and verification info
    try {
      const mailOptions = {
        from: '"Career Portal Lesotho Admin" <noreply@careerportalls.org>',
        to: email,
        subject: '🎓 Welcome to Career Portal Lesotho - Your Institute Account',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
            <div style="text-align: center; margin-bottom: 20px;">
              <h2 style="color: #007bff; margin-bottom: 5px;">Welcome to Career Portal Lesotho!</h2>
              <p style="color: #666; font-size: 16px;">Your institute account has been created by the administrator</p>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
              <h3 style="color: #333; margin-top: 0;">Account Information</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #666; width: 120px;"><strong>Institute:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${institute_name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>Email:</strong></td>
                  <td style="padding: 8px 0; color: #333;">${email}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>Password:</strong></td>
                  <td style="padding: 8px 0; color: #333; font-family: monospace; background-color: #fff; padding: 4px 8px; border-radius: 4px; border: 1px solid #ddd;">${password}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #666;"><strong>Status:</strong></td>
                  <td style="padding: 8px 0;">
                    <span style="padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; 
                      background-color: ${status === 'approved' ? '#d4edda' : status === 'rejected' ? '#f8d7da' : '#fff3cd'};
                      color: ${status === 'approved' ? '#155724' : status === 'rejected' ? '#721c24' : '#856404'};">
                      ${status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending Review'}
                    </span>
                  </td>
                </tr>
              </table>
            </div>

            <div style="margin-bottom: 20px;">
              <h3 style="color: #333; margin-top: 0;">Next Steps</h3>
              <ul style="color: #333; padding-left: 20px;">
                <li>Login to your account at: <a href="http://localhost:5173/login" style="color: #007bff;">http://localhost:5173/login</a></li>
                <li>Change your password after first login for security</li>
                <li>Complete your institute profile information</li>
                <li>Add faculties and courses to your institute</li>
                ${status === 'approved' ? '<li>Your institute is already approved and visible to students</li>' : ''}
                ${status === 'pending' ? '<li>Your institute is pending review by admin and will be visible after approval</li>' : ''}
              </ul>
            </div>

            <div style="background-color: #e8f4fd; padding: 15px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #007bff;">
              <h4 style="color: #007bff; margin-top: 0;">⚠️ Security Notice</h4>
              <p style="color: #333; margin: 5px 0; font-size: 14px;">
                Please keep your login credentials secure. It is recommended to:
              </p>
              <ul style="color: #333; padding-left: 20px; font-size: 14px; margin: 5px 0;">
                <li>Change your password immediately after first login</li>
                <li>Use a strong, unique password</li>
                <li>Do not share your credentials with anyone</li>
              </ul>
            </div>

            <div style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
              <p style="color: #666; font-size: 14px; margin: 0;">
                Need help? Contact our support team at <a href="mailto:support@careerportalls.org" style="color: #007bff;">support@careerportalls.org</a>
              </p>
              <p style="color: #999; font-size: 12px; margin-top: 10px;">
                This email was automatically generated by Career Portal Lesotho Admin Panel
              </p>
            </div>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);
      console.log(`📧 Institute account email sent to: ${email}`);

      // Send confirmation email to admin
      const adminMailOptions = {
        from: '"Career Portal Lesotho" <noreply@careerportalls.org>',
        to: req.user.email,
        subject: `✅ Institute Created: ${institute_name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #007bff;">Institute Created Successfully</h2>
            <p>You have successfully created a new institute account:</p>
            
            <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Institute:</strong> ${institute_name}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Status:</strong> ${status}</p>
              <p><strong>Institute ID:</strong> ${instituteId}</p>
              <p><strong>Created at:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <p>An email with login credentials has been sent to the institute's email address.</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 14px;">
              Career Portal Lesotho Admin Panel
            </p>
          </div>
        `
      };

      await transporter.sendMail(adminMailOptions);
      console.log(`📧 Confirmation email sent to admin: ${req.user.email}`);

    } catch (emailError) {
      console.error('Failed to send email:', emailError);
      // Don't fail the request if email fails, just log it
    }

    res.status(201).json({
      message: 'Institute created successfully. Login credentials have been emailed to the institute.',
      instituteId: instituteId,
      userId: userId,
      email: email,
      institute_name: institute_name,
      status: status,
      note: 'Password has been sent to the institute via email.'
    });

  } catch (error) {
    console.error('Create institute admin error:', error);
    res.status(500).json({ 
      message: 'Server error creating institute',
      error: error.message 
    });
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

app.put('/api/courses/:id/requirements', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;
    const { requirements } = req.body;

    console.log('📝 Updating requirements for course:', id);

    // Validate requirements is an array
    if (!Array.isArray(requirements)) {
      return res.status(400).json({ 
        message: 'Requirements must be an array' 
      });
    }

    // Verify the course belongs to this institute
    const [courseCheck] = await db.execute(`
      SELECT c.id 
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found or access denied' });
    }

    // Validate each requirement
    const validRequirements = requirements.map(req => ({
      type: req.type || 'general',
      text: req.text || '',
      required: req.required !== false // Default to true if not specified
    }));

    console.log('✅ Validated requirements:', validRequirements);

    // Update course with requirements
    const [result] = await db.execute(
      'UPDATE courses SET requirements = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [JSON.stringify(validRequirements), id]
    );

    console.log('✅ Requirements updated, affected rows:', result.affectedRows);

    res.json({ 
      message: 'Requirements updated successfully',
      requirements: validRequirements 
    });

  } catch (error) {
    console.error('❌ Update requirements error:', error);
    res.status(500).json({ 
      message: 'Server error updating requirements',
      error: error.message 
    });
  }
});

// Get course requirements for institute - INSTITUTE ONLY
app.get('/api/institutes/courses/:id/requirements', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify the course belongs to this institute
    const [courseCheck] = await db.execute(`
      SELECT c.id, c.requirements 
      FROM courses c
      JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (courseCheck.length === 0) {
      return res.status(404).json({ message: 'Course not found or access denied' });
    }

    const course = courseCheck[0];
    let requirements = [];

    if (course.requirements) {
      try {
        requirements = typeof course.requirements === 'string' 
          ? JSON.parse(course.requirements) 
          : course.requirements;
      } catch (parseError) {
        console.error('Error parsing requirements JSON:', parseError);
        requirements = [];
      }
    }

    res.json({ requirements });

  } catch (error) {
    console.error('Get institute requirements error:', error);
    res.status(500).json({ message: 'Server error fetching requirements' });
  }
});

app.get('/api/institutes/applications/:id', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    const [applications] = await db.execute(`
      SELECT 
        a.*,
        c.name as course_name,
        c.description as course_description,
        c.fee_amount,
        c.featured_image as course_image,
        s.first_name,
        s.last_name,
        s.national_id,
        s.date_of_birth,
        s.phone as student_phone,
        s.address as student_address,
        s.city as student_city,
        s.high_school_name,
        s.graduation_year,
        s.profile_picture,
        u.email as student_email,
        ad.decision as admission_decision,
        ad.decision_notes,
        ad.is_published as decision_published,
        ad.created_at as decision_date,
        ad.published_at as decision_published_date,
        i.name as institute_name,
        i.logo_url as institute_logo
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN faculties f ON c.faculty_id = f.id
      JOIN institutes i ON f.institute_id = i.id
      LEFT JOIN admission_decisions ad ON a.id = ad.application_id
      WHERE a.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (applications.length === 0) {
      return res.status(404).json({ message: 'Application not found or access denied' });
    }

    res.json(applications[0]);

  } catch (error) {
    console.error('Get application details error:', error);
    res.status(500).json({ message: 'Server error fetching application details' });
  }
});

// Get application subjects
app.get('/api/institutes/applications/:id/subjects', authenticateInstitute, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify application belongs to institute
    const [appCheck] = await db.execute(`
      SELECT a.id 
      FROM applications a
      JOIN courses c ON a.course_id = c.id
      JOIN faculties f ON c.faculty_id = f.id
      WHERE a.id = ? AND f.institute_id = ?
    `, [id, req.instituteId]);

    if (appCheck.length === 0) {
      return res.status(404).json({ message: 'Application not found or access denied' });
    }

    const [subjects] = await db.execute(
      'SELECT * FROM application_subjects WHERE application_id = ? ORDER BY id',
      [id]
    );

    res.json(subjects);

  } catch (error) {
    console.error('Get application subjects error:', error);
    res.status(500).json({ message: 'Server error fetching application subjects' });
  }
});

// Download document endpoint
app.get('/api/documents/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, 'public', 'documents', 'applications', filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Set appropriate headers
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes = {
      '.pdf': 'application/pdf',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png'
    };

    res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    res.sendFile(filePath);
  } catch (error) {
    console.error('Download document error:', error);
    res.status(500).json({ message: 'Server error downloading document' });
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

// ==================== UPDATED APPLICATION ROUTES WITH VALIDATIONS ====================

// STRICT BACKEND VALIDATION FOR APPLICATIONS ROUTE (UPDATED with 2-course limit)
app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { course_id, subjects, documents } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!course_id) {
      return res.status(400).json({ message: 'Course ID is required' });
    }

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ message: 'Subjects are required' });
    }

    // Get student ID
    const [students] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    
    const student_id = students[0].id;

    // Get course with requirements
    const [courses] = await db.execute(
      `SELECT c.*, f.institute_id, i.name as institute_name 
       FROM courses c 
       JOIN faculties f ON c.faculty_id = f.id 
       JOIN institutes i ON f.institute_id = i.id
       WHERE c.id = ?`,
      [course_id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const course = courses[0];
    const institute_id = course.institute_id;

    // ========== 2-COURSE LIMIT PER INSTITUTE CHECK ==========
    const currentAppCount = await checkCourseLimitPerInstitute(student_id, institute_id);
    
    if (currentAppCount >= 2) {
      console.log('❌ Application rejected - exceeds 2-course limit:', {
        studentId: student_id,
        instituteId: institute_id,
        instituteName: course.institute_name,
        currentCount: currentAppCount,
        limit: 2
      });
      
      return res.status(400).json({
        success: false,
        message: `You cannot apply for more than 2 courses at ${course.institute_name}`,
        errorType: 'course_limit_exceeded',
        currentApplications: currentAppCount,
        limit: 2,
        instituteName: course.institute_name,
        note: 'You can withdraw an existing application to apply for this course'
      });
    }

    // ========== CHECK IF STUDENT HAS ALREADY ACCEPTED ELSEWHERE ==========
    const acceptedOffer = await checkIfStudentHasAcceptedElsewhere(student_id);
    
    if (acceptedOffer) {
      console.log('❌ Application rejected - student has accepted offer elsewhere:', {
        studentId: student_id,
        acceptedAtInstitute: acceptedOffer.institute_name,
        acceptedCourse: acceptedOffer.course_name
      });
      
      return res.status(400).json({
        success: false,
        message: `You have already accepted an offer from ${acceptedOffer.institute_name}`,
        errorType: 'already_accepted_elsewhere',
        acceptedInstitute: acceptedOffer.institute_name,
        acceptedCourse: acceptedOffer.course_name,
        note: 'You cannot apply to other institutes once you have accepted an offer'
      });
    }

    // ========== STRICT GRADE VALIDATION ==========
    let requirements = [];
    try {
      if (course.requirements) {
        if (typeof course.requirements === 'string') {
          requirements = JSON.parse(course.requirements);
        } else {
          requirements = course.requirements;
        }
      }
    } catch (error) {
      console.error('Error parsing requirements:', error);
    }

    // Define grade hierarchy (F is lowest, A is highest)
    const gradeHierarchy = ['F', 'E', 'D', 'C', 'B', 'A'];
    const extendedGradeHierarchy = ['F', 'E', 'D', 'C', 'B', 'A', 'Pass', 'Merit', 'Distinction'];
    
    const validationErrors = [];
    const passedRequirements = [];

    // Check each requirement
    for (const req of requirements) {
      if (req.type === 'subject' && req.required !== false) {
        let subjectName = '';
        let requiredGrade = '';
        
        // Parse requirement text format: "English: Minimum grade C"
        if (req.text) {
          const parts = req.text.split(':');
          if (parts.length >= 2) {
            subjectName = parts[0].trim();
            
            // Extract grade from "Minimum grade C" or "Minimum C"
            const gradeMatch = parts[1].match(/Minimum\s+(?:grade\s+)?([A-F]|Pass|Merit|Distinction)/i);
            if (gradeMatch) {
              requiredGrade = gradeMatch[1].charAt(0).toUpperCase() + gradeMatch[1].slice(1).toLowerCase();
            }
          }
        }
        
        if (subjectName && requiredGrade) {
          // Find matching subject in student's submitted subjects
          const studentSubject = subjects.find(subj => 
            subj.subject_name.toLowerCase().includes(subjectName.toLowerCase()) ||
            subjectName.toLowerCase().includes(subj.subject_name.toLowerCase())
          );
          
          if (!studentSubject) {
            validationErrors.push({
              subject: subjectName,
              error: 'Subject not provided',
              requirement: `Minimum grade: ${requiredGrade}`,
              status: 'missing'
            });
            continue;
          }
          
          if (!studentSubject.grade) {
            validationErrors.push({
              subject: subjectName,
              error: 'Grade not provided',
              requirement: `Minimum grade: ${requiredGrade}`,
              status: 'no_grade'
            });
            continue;
          }
          
          // Normalize grades for comparison
          const studentGrade = studentSubject.grade.trim();
          const normalizedStudentGrade = studentGrade.length > 1 
            ? studentGrade.charAt(0).toUpperCase() + studentGrade.slice(1).toLowerCase()
            : studentGrade.toUpperCase();
            
          const normalizedRequiredGrade = requiredGrade.length > 1 
            ? requiredGrade.charAt(0).toUpperCase() + requiredGrade.slice(1).toLowerCase()
            : requiredGrade.toUpperCase();
          
          // Get grade indices for comparison
          let studentGradeIndex = gradeHierarchy.indexOf(normalizedStudentGrade);
          let requiredGradeIndex = gradeHierarchy.indexOf(normalizedRequiredGrade);
          
          // If not found in standard grades, check extended grades
          if (studentGradeIndex === -1) {
            studentGradeIndex = extendedGradeHierarchy.indexOf(normalizedStudentGrade);
          }
          if (requiredGradeIndex === -1) {
            requiredGradeIndex = extendedGradeHierarchy.indexOf(normalizedRequiredGrade);
          }
          
          // Handle Pass/Merit/Distinction system
          if (studentGradeIndex === -1) {
            validationErrors.push({
              subject: subjectName,
              error: `Invalid grade '${studentGrade}'. Valid grades: ${gradeHierarchy.join(', ')} or Pass, Merit, Distinction`,
              requirement: `Minimum grade: ${requiredGrade}`,
              studentGrade: studentGrade,
              status: 'invalid_grade'
            });
            continue;
          }
          
          if (requiredGradeIndex === -1) {
            validationErrors.push({
              subject: subjectName,
              error: `Invalid requirement grade '${requiredGrade}'`,
              requirement: `Minimum grade: ${requiredGrade}`,
              studentGrade: studentGrade,
              status: 'invalid_requirement'
            });
            continue;
          }
          
          // Check if student grade meets requirement
          if (studentGradeIndex < requiredGradeIndex) {
            validationErrors.push({
              subject: subjectName,
              error: `Grade ${studentGrade} is below minimum required ${requiredGrade}`,
              requirement: `Minimum grade: ${requiredGrade}`,
              studentGrade: studentGrade,
              requiredGrade: requiredGrade,
              status: 'below_minimum'
            });
          } else {
            passedRequirements.push({
              subject: subjectName,
              requirement: `Minimum grade: ${requiredGrade}`,
              studentGrade: studentGrade,
              status: 'met'
            });
          }
        }
      }
    }

    // ========== STRICT REJECTION IF ANY REQUIREMENTS NOT MET ==========
    if (validationErrors.length > 0) {
      console.log('❌ Application rejected - requirements not met:', {
        courseId: course_id,
        courseName: course.name,
        studentId: student_id,
        failedRequirements: validationErrors
      });
      
      return res.status(400).json({
        success: false,
        message: 'Application does not meet course requirements',
        requirementsNotMet: validationErrors,
        passedRequirements: passedRequirements,
        courseName: course.name,
        instituteName: course.institute_name
      });
    }

    // Check if application already exists (AFTER validation to prevent spamming)
    const [existingApps] = await db.execute(
      'SELECT id FROM applications WHERE student_id = ? AND course_id = ?',
      [student_id, course_id]
    );

    if (existingApps.length > 0) {
           return res.status(400).json({ 
        message: 'Application already submitted for this course' 
      });
    }

    // ========== ALL REQUIREMENTS MET - SAVE APPLICATION ==========
    console.log('✅ All requirements met for course:', {
      courseId: course_id,
      courseName: course.name,
      studentId: student_id,
      passedRequirements: passedRequirements,
      currentAppCount: currentAppCount + 1,
      limit: 2
    });

    // Save application
    const [applicationResult] = await db.execute(
      `INSERT INTO applications 
       (student_id, course_id, institute_id, status, submitted_at, documents) 
       VALUES (?, ?, ?, 'submitted', CURRENT_TIMESTAMP, ?)`,
      [student_id, course_id, institute_id, JSON.stringify(documents || {})]
    );

    const application_id = applicationResult.insertId;

    // Save subjects
    for (const subject of subjects) {
      if (subject.subject_name && subject.grade) {
        await db.execute(
          `INSERT INTO application_subjects 
           (application_id, subject_name, grade) 
           VALUES (?, ?, ?)`,
          [application_id, subject.subject_name.trim(), subject.grade.trim()]
        );
      }
    }

    // Log successful application
    console.log('📋 Application submitted successfully:', {
      applicationId: application_id,
      courseId: course_id,
      studentId: student_id,
      instituteId: institute_id,
      subjectsCount: subjects.length,
      currentAppCountAtInstitute: currentAppCount + 1
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application_id: application_id,
      course_name: course.name,
      institute_name: course.institute_name,
      passedRequirements: passedRequirements,
      currentApplicationsAtInstitute: currentAppCount + 1,
      limit: 2
    });

  } catch (error) {
    console.error('❌ Application submission error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Application submission failed',
      error: error.message 
    });
  }
});

// Application validation endpoint (UPDATED with 2-course limit)
app.post('/api/applications/validate', authenticateToken, async (req, res) => {
  try {
    const { course_id, subjects } = req.body;
    const userId = req.user.id;

    if (!course_id || !subjects) {
      return res.status(400).json({ message: 'Course ID and subjects are required' });
    }

    // Get student ID
    const [students] = await db.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [userId]
    );
    
    if (students.length === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }
    
    const student_id = students[0].id;

    // Get course with requirements
    const [courses] = await db.execute(
      `SELECT c.*, f.institute_id, i.name as institute_name 
       FROM courses c 
       JOIN faculties f ON c.faculty_id = f.id 
       JOIN institutes i ON f.institute_id = i.id
       WHERE c.id = ?`,
      [course_id]
    );
    
    if (courses.length === 0) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const course = courses[0];
    const institute_id = course.institute_id;

    // ========== 2-COURSE LIMIT PER INSTITUTE CHECK ==========
    const currentAppCount = await checkCourseLimitPerInstitute(student_id, institute_id);
    const courseLimitValid = currentAppCount < 2;

    // ========== CHECK IF STUDENT HAS ALREADY ACCEPTED ELSEWHERE ==========
    const acceptedOffer = await checkIfStudentHasAcceptedElsewhere(student_id);
    const noAcceptedElsewhere = !acceptedOffer;

    // ========== GRADE VALIDATION ==========
    let requirements = [];
    try {
      if (course.requirements) {
        if (typeof course.requirements === 'string') {
          requirements = JSON.parse(course.requirements);
        } else {
          requirements = course.requirements;
        }
      }
    } catch (error) {
      console.error('Error parsing requirements:', error);
    }

    // Define grade hierarchy (F is lowest, A is highest)
    const gradeHierarchy = ['F', 'E', 'D', 'C', 'B', 'A'];
    const extendedGradeHierarchy = ['F', 'E', 'D', 'C', 'B', 'A', 'Pass', 'Merit', 'Distinction'];
    
    const validationErrors = [];
    const passedRequirements = [];
    let gradeRequirementsMet = true;

    // Check each requirement
    for (const req of requirements) {
      if (req.type === 'subject' && req.required !== false) {
        let subjectName = '';
        let requiredGrade = '';
        
        if (req.text) {
          const parts = req.text.split(':');
          if (parts.length >= 2) {
            subjectName = parts[0].trim();
            const gradeMatch = parts[1].match(/Minimum\s+(?:grade\s+)?([A-F]|Pass|Merit|Distinction)/i);
            if (gradeMatch) {
              requiredGrade = gradeMatch[1].charAt(0).toUpperCase() + gradeMatch[1].slice(1).toLowerCase();
            }
          }
        }
        
        if (subjectName && requiredGrade) {
          const studentSubject = subjects.find(subj => 
            subj.subject_name.toLowerCase().includes(subjectName.toLowerCase()) ||
            subjectName.toLowerCase().includes(subj.subject_name.toLowerCase())
          );
          
          if (!studentSubject) {
            validationErrors.push({
              subject: subjectName,
              error: 'Subject not provided',
              requirement: requiredGrade,
              status: 'missing',
              icon: '✗'
            });
            gradeRequirementsMet = false;
            continue;
          }
          
          if (!studentSubject.grade) {
            validationErrors.push({
              subject: subjectName,
              error: 'Grade not provided',
              requirement: requiredGrade,
              status: 'no_grade',
              icon: '✗'
            });
            gradeRequirementsMet = false;
            continue;
          }
          
          const studentGrade = studentSubject.grade.trim();
          const normalizedStudentGrade = studentGrade.length > 1 
            ? studentGrade.charAt(0).toUpperCase() + studentGrade.slice(1).toLowerCase()
            : studentGrade.toUpperCase();
            
          const normalizedRequiredGrade = requiredGrade.length > 1 
            ? requiredGrade.charAt(0).toUpperCase() + requiredGrade.slice(1).toLowerCase()
            : requiredGrade.toUpperCase();
          
          let studentGradeIndex = gradeHierarchy.indexOf(normalizedStudentGrade);
          let requiredGradeIndex = gradeHierarchy.indexOf(normalizedRequiredGrade);
          
          if (studentGradeIndex === -1) {
            studentGradeIndex = extendedGradeHierarchy.indexOf(normalizedStudentGrade);
          }
          if (requiredGradeIndex === -1) {
            requiredGradeIndex = extendedGradeHierarchy.indexOf(normalizedRequiredGrade);
          }
          
          if (studentGradeIndex === -1 || requiredGradeIndex === -1) {
            validationErrors.push({
              subject: subjectName,
              error: `Invalid grade format`,
              requirement: requiredGrade,
              studentGrade: studentGrade,
              status: 'invalid',
              icon: '✗'
            });
            gradeRequirementsMet = false;
            continue;
          }
          
          if (studentGradeIndex < requiredGradeIndex) {
            validationErrors.push({
              subject: subjectName,
              error: `Below minimum (${studentGrade} < ${requiredGrade})`,
              requirement: requiredGrade,
              studentGrade: studentGrade,
              requiredGrade: requiredGrade,
              status: 'below_minimum',
              icon: '✗'
            });
            gradeRequirementsMet = false;
          } else {
            passedRequirements.push({
              subject: subjectName,
              requirement: requiredGrade,
              studentGrade: studentGrade,
              status: 'met',
              icon: '✓'
            });
          }
        }
      }
    }

    // Check if grade requirements are met
    gradeRequirementsMet = validationErrors.length === 0;

    // Overall validation result
    const allValid = courseLimitValid && noAcceptedElsewhere && gradeRequirementsMet;

    // Build response with all validation results
    const response = {
      valid: allValid,
      allValidations: {
        courseLimit: {
          valid: courseLimitValid,
          current: currentAppCount,
          limit: 2,
          message: courseLimitValid 
            ? `✅ You can apply (${currentAppCount}/2 applications at ${course.institute_name})`
            : `❌ Exceeds 2-course limit at ${course.institute_name} (${currentAppCount}/2)`
        },
        noAcceptedElsewhere: {
          valid: noAcceptedElsewhere,
          message: noAcceptedElsewhere
            ? '✅ No accepted offers from other institutes'
            : `❌ Already accepted offer from ${acceptedOffer.institute_name}`
        },
        gradeRequirements: {
          valid: gradeRequirementsMet,
          errors: validationErrors,
          passed: passedRequirements,
          message: gradeRequirementsMet
            ? '✅ Meets all grade requirements'
            : '❌ Does not meet all grade requirements'
        }
      },
      courseName: course.name,
      instituteName: course.institute_name,
      message: allValid 
        ? '✅ All validations passed! You can submit your application.' 
        : '❌ Please fix the validation issues above.'
    };

    // Add accepted offer details if exists
    if (acceptedOffer) {
      response.allValidations.noAcceptedElsewhere.details = {
        acceptedInstitute: acceptedOffer.institute_name,
        acceptedCourse: acceptedOffer.course_name,
        acceptedDate: acceptedOffer.published_at
      };
    }

    res.json(response);

  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ 
      message: 'Server error validating application',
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

// Configure multer for application documents
const applicationStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, 'public', 'documents', 'applications');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'application-' + req.params.applicationId + '-' + file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const applicationUpload = multer({
  storage: applicationStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, JPEG, and PNG files are allowed!'), false);
    }
  }
});

// Add this route for uploading application documents
app.post('/api/upload/application-document/:applicationId/:documentType', 
  authenticateToken, 
  applicationUpload.single('file'), 
  async (req, res) => {
    try {
      const { applicationId, documentType } = req.params;
      
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }
      
      // Verify the application belongs to the logged-in student
      const userId = req.user.id;
      
      const [applications] = await db.execute(`
        SELECT a.id 
        FROM applications a
        JOIN students s ON a.student_id = s.id
        WHERE a.id = ? AND s.user_id = ?
      `, [applicationId, userId]);
      
      if (applications.length === 0) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      // File path relative to public directory
      const file_url = `/documents/applications/${req.file.filename}`;
      
      // Update the documents JSON in applications table
      const [app] = await db.execute(
        'SELECT documents FROM applications WHERE id = ?',
        [applicationId]
      );
      
      let documents = {};
      if (app.length > 0 && app[0].documents) {
        try {
          documents = typeof app[0].documents === 'string' 
            ? JSON.parse(app[0].documents) 
            : app[0].documents;
        } catch (error) {
          console.error('Error parsing documents:', error);
        }
      }
      
      // Update the specific document type
      documents[documentType] = {
        file_url: file_url,
        file_name: req.file.originalname,
        file_size: req.file.size,
        uploaded_at: new Date().toISOString(),
        mimetype: req.file.mimetype
      };
      
      await db.execute(
        'UPDATE applications SET documents = ? WHERE id = ?',
        [JSON.stringify(documents), applicationId]
      );
      
      res.json({ 
        message: 'Document uploaded successfully',
        file_url: file_url,
        document_type: documentType 
      });
      
    } catch (error) {
      console.error('Upload document error:', error);
      res.status(500).json({ message: 'Server error uploading document' });
    }
  }
);




// ==================== DEBUG ROUTE ====================

// Temporary debug route to check database counts
app.get('/api/admin/debug-stats', async (req, res) => {
  try {
    console.log('🔧 DEBUG: Checking database counts...');
    
    // Check each table
    const queries = [
      'SELECT COUNT(*) as count FROM users',
      'SELECT COUNT(*) as count FROM users WHERE role = "student"',
      'SELECT COUNT(*) as count FROM users WHERE role = "institute"',
      'SELECT COUNT(*) as count FROM institutes',
      'SELECT COUNT(*) as count FROM institutes WHERE status = "pending"',
      'SELECT COUNT(*) as count FROM applications',
      'SELECT COUNT(*) as count FROM courses',
      'SELECT COUNT(*) as count FROM faculties'
    ];
    
    const results = {};
    for (const query of queries) {
      const [rows] = await db.execute(query);
      const tableName = query.split('FROM')[1].split('WHERE')[0].trim();
      results[tableName] = rows[0].count;
      console.log(`${tableName}: ${rows[0].count}`);
    }
    
    res.json({ 
      message: 'Database debug info',
      results,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: error.message });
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
  console.log(`👨‍💼 Admin routes enabled at /api/admin/`);
  console.log(`✅ 2-course limit per institute enforced`);
  console.log(`✅ Cross-institute admission prevention enabled`);
});