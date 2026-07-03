import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import pool, { query } from './db.js';
import { mathFormulas } from './math_formulas.js';
import { teluguLetters } from './telugu_letters.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_student_matching_app_123';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Ensure uploads folder exists
const uploadsDir = path.resolve('uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

// --- AI DOUBT SOLVER RESOLUTION HELPER ---
function getDoubtAnswer(questionText, fileName, fileType) {
  const query = (questionText || '').toLowerCase();
  const name = (fileName || '').toLowerCase();
  
  // 1. Try to find a matching formula in the mathFormulas database first!
  for (const item of mathFormulas) {
    const match = item.keywords.some(keyword => {
      if (/^[a-zA-Z0-9\s]+$/.test(keyword)) {
        const regex = new RegExp('\\b' + keyword + '\\b', 'i');
        return regex.test(query) || regex.test(name);
      } else {
        return query.includes(keyword) || name.includes(keyword);
      }
    });
    if (match) {
      let subject = 'Maths';
      if (item.classes.includes('Basics') && !item.topic.match(/Addition|Subtraction|Multiplication|Division|Property/i)) {
        subject = 'General';
      }
      if (item.classes.includes('Conversions')) {
        subject = 'General';
      }
      return {
        subject,
        title: `${item.topic} (${item.classes})`,
        explanation: item.details,
        importantQuestions: [
          {
            question: item.practice_question,
            answer: item.practice_answer
          },
          {
            question: `What is the standard formula or rule for ${item.topic}?`,
            answer: `The formula is: ${item.formula}`
          }
        ]
      };
    }
  }

  // 1b. Try to find a matching topic in the teluguLetters database!
  for (const item of teluguLetters) {
    const match = item.keywords.some(keyword => {
      if (/^[a-zA-Z0-9\s]+$/.test(keyword)) {
        const regex = new RegExp('\\b' + keyword + '\\b', 'i');
        return regex.test(query) || regex.test(name);
      } else {
        return query.includes(keyword) || name.includes(keyword);
      }
    });
    if (match) {
      return {
        subject: 'Telugu',
        title: item.topic,
        explanation: item.details,
        importantQuestions: [
          {
            question: item.practice_question,
            answer: item.practice_answer
          },
          {
            question: `What is the full list or symbol guide for ${item.topic}?`,
            answer: item.formula
          }
        ]
      };
    }
  }

  // 2. Otherwise, check general subjects:
  // Math check
  if (
    query.includes('math') || query.includes('solve') || query.includes('+') || 
    query.includes('-') || query.includes('*') || query.includes('/') || 
    query.includes('=') || query.includes('algebra') || query.includes('trig') ||
    name.includes('math') || name.includes('calc') || name.includes('algebra') || name.includes('geometry')
  ) {
    return {
      subject: 'Maths',
      title: 'Math Problem Step-by-Step Solution',
      explanation: [
        'Identify the arithmetic operators and equations in the question. We analyze the algebraic relationships.',
        'Simplify step-by-step: If you have an equation like 2x + 5 = 15, subtract 5 from both sides to isolate the variable: 2x = 10.',
        'Solve for the variable: Divide both sides by 2 to find x = 5. Keep both sides balanced.',
        'Verify: Plug the value back into the original equation (e.g., 2(5) + 5 = 15) to confirm it is correct.'
      ],
      importantQuestions: [
        {
          question: 'Solve step-by-step: 3x + 9 = 27.',
          answer: 'Subtract 9 from both sides: 3x = 18. Then divide by 3: x = 6. Verification: 3(6) + 9 = 18 + 9 = 27.'
        },
        {
          question: 'Explain the difference between a variable and a constant.',
          answer: 'A variable represents an unknown value (like x or y) that can change. A constant is a fixed number (like 5 or 9) that stays the same.'
        }
      ]
    };
  }

  // Biology check
  if (
    query.includes('biology') || query.includes('cell') || query.includes('photosynthesis') || 
    query.includes('plant') || query.includes('animal') || query.includes('mitosis') ||
    query.includes('dna') || query.includes('organism') ||
    name.includes('biology') || name.includes('bio')
  ) {
    return {
      subject: 'Biology',
      title: 'Biology & Life Sciences Foundations',
      explanation: [
        'Identify biological systems and organism structures. Analyze life processes.',
        'Study cell theory: All living organisms are composed of cells as the basic unit of life.',
        'Understand photosynthesis: How green plants convert light energy into chemical energy (glucose).',
        'Analyze cell division: Master the stages of Mitosis (Prophase, Metaphase, Anaphase, Telophase).'
      ],
      importantQuestions: [
        {
          question: 'What is the definition of photosynthesis?',
          answer: 'Photosynthesis is the process by which green plants and some other organisms use sunlight to synthesize nutrients from carbon dioxide and water.'
        },
        {
          question: 'What are the main stages of mitosis?',
          answer: 'Mitosis consists of four main stages: Prophase, Metaphase, Anaphase, and Telophase.'
        }
      ]
    };
  }

  // Physics check
  if (
    query.includes('physics') || query.includes('gravity') || query.includes('force') || 
    query.includes('motion') || query.includes('energy') || query.includes('light') ||
    query.includes('wave') || query.includes('speed') || query.includes('velocity') || query.includes('newton') ||
    name.includes('physics') || name.includes('phys')
  ) {
    return {
      subject: 'Physics',
      title: 'Physics & Laws of Nature',
      explanation: [
        'Identify physical quantities, forces, and motion principles.',
        'Study Newton\'s Laws of Motion: Inertia (1st), Force = Mass x Acceleration (2nd), Action-Reaction (3rd).',
        'Analyze gravity: The universal force of attraction acting between all matter.',
        'Understand energy conservation: Energy cannot be created or destroyed, only transformed.'
      ],
      importantQuestions: [
        {
          question: 'State Newton\'s Second Law of Motion.',
          answer: 'The acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass (F = ma).'
        },
        {
          question: 'What is the speed of light in a vacuum?',
          answer: 'The speed of light in a vacuum is approximately 3.00 x 10^8 meters per second (300,000 km/s).'
        }
      ]
    };
  }

  // Chemistry check
  if (
    query.includes('chemistry') || query.includes('atom') || query.includes('molecule') || 
    query.includes('element') || query.includes('reaction') || query.includes('acid') ||
    query.includes('base') || query.includes('chemical') || query.includes('bond') ||
    name.includes('chemistry') || name.includes('chem')
  ) {
    return {
      subject: 'Chemistry',
      title: 'Chemistry & Properties of Matter',
      explanation: [
        'Identify chemical structures, atoms, elements, and periodic trends.',
        'Understand atomic structure: Protons and neutrons in the nucleus, surrounded by electrons.',
        'Analyze chemical bonds: Ionic (transfer of electrons) and covalent (sharing of electrons).',
        'Learn pH scale: Acids have a pH less than 7, bases have a pH greater than 7, and neutral is 7.'
      ],
      importantQuestions: [
        {
          question: 'What is a covalent bond?',
          answer: 'A chemical bond formed when two atoms share one or more pairs of electrons.'
        },
        {
          question: 'What is the pH of pure water?',
          answer: 'Pure water has a neutral pH of 7.'
        }
      ]
    };
  }

  // Zoology check
  if (
    query.includes('zoology') || query.includes('mammal') || query.includes('reptile') || 
    query.includes('vertebrate') || query.includes('evolution') || query.includes('species') ||
    name.includes('zoology') || name.includes('zoo')
  ) {
    return {
      subject: 'Zoology',
      title: 'Zoology & Animal Biology',
      explanation: [
        'Study animal kingdom classifications, behaviors, and evolutionary lineages.',
        'Analyze vertebrates (animals with backbones) and invertebrates.',
        'Understand mammal characteristics: Warm-blooded, hair/fur, and mammary glands.',
        'Study adaptation: How animal species develop traits to survive in their environment.'
      ],
      importantQuestions: [
        {
          question: 'What defines a vertebrate?',
          answer: 'An animal belonging to the subphylum Vertebrata, characterized by having a backbone or spinal column.'
        },
        {
          question: 'Explain the term adaptation in zoology.',
          answer: 'An evolutionary process where an animal becomes better suited to its habitat, improving its survival rates.'
        }
      ]
    };
  }

  // Geography check
  if (
    query.includes('geography') || query.includes('map') || query.includes('earth') || 
    query.includes('capital') || query.includes('country') || query.includes('globe') ||
    query.includes('ocean') || query.includes('continent') || query.includes('river') ||
    name.includes('geography') || name.includes('geo')
  ) {
    return {
      subject: 'Geography',
      title: 'Geography & Earth Sciences',
      explanation: [
        'Identify geographical maps, coordinates, landforms, and atmospheres.',
        'Study the Earth\'s structure: Crust, mantle, outer core, and inner core.',
        'Analyze the seven continents: Asia, Africa, North America, South America, Antarctica, Europe, and Australia.',
        'Understand geographic zones: Equator, tropics, and polar regions.'
      ],
      importantQuestions: [
        {
          question: 'What are the layers of the Earth?',
          answer: 'The Earth is structured into the crust, mantle, outer core, and inner core.'
        },
        {
          question: 'Name the seven continents of the world.',
          answer: 'Asia, Africa, North America, South America, Antarctica, Europe, and Australia.'
        }
      ]
    };
  }

  // History check
  if (
    query.includes('history') || query.includes('war') || query.includes('independence') || 
    query.includes('freedom') || query.includes('gandhi') || query.includes('revolution') ||
    query.includes('ancient') || query.includes('empire') ||
    name.includes('history') || name.includes('hist')
  ) {
    return {
      subject: 'History',
      title: 'History & World Civilizations',
      explanation: [
        'Analyze historical sources, timelines, events, and cultural impacts.',
        'Study ancient civilizations: Mesopotamia, Ancient Egypt, Indus Valley, and Ancient Greece.',
        'Understand key political revolutions and independence movements globally.',
        'Evaluate the social, economic, and political causes of major world conflicts.'
      ],
      importantQuestions: [
        {
          question: 'Who was Mahatma Gandhi in Indian history?',
          answer: 'A leader of the Indian independence movement against British rule, famous for his philosophy of nonviolent resistance.'
        },
        {
          question: 'What is considered the cradle of civilization?',
          answer: 'Mesopotamia, located in the Tigris–Euphrates river system, where early urban societies first developed.'
        }
      ]
    };
  }

  // 3. Dynamic Fallback for completely custom/unmatched queries
  const displayQuery = questionText ? questionText.trim() : (fileName || 'your study topic');
  const cleanTitle = displayQuery.charAt(0).toUpperCase() + displayQuery.slice(1);
  return {
    subject: 'General',
    title: `Study Guide: ${cleanTitle}`,
    explanation: [
      `The query or document details "${displayQuery}", which forms an active learning topic.`,
      `To master this topic, we analyze the core definitions, functions, and key features of ${displayQuery}.`,
      `Applying "${displayQuery}" in regular exercises builds vocabulary, logical reasoning, and cognitive awareness.`,
      `Track your study topics daily using the topics drawer checklist and discuss with peers in your chat rooms.`
    ],
    importantQuestions: [
      {
        question: `What is the core definition of "${displayQuery}"?`,
        answer: `It is an academic term or homework topic that fits into our school subjects, helping us build learning fluency.`
      },
      {
        question: `How can I study "${displayQuery}" more effectively?`,
        answer: 'Read relevant textbooks, add it to your Topics Today checklist in the sidebar drawer, and launch a voice call with your classmates.'
      }
    ]
  };
}

// --- ROLE-BASED ACCESS CONTROL MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = payload; // payload contains id, email, role
    next();
  });
};

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Unauthorized: Access restricted to ' + allowedRoles.join(', ') });
    }
    next();
  };
};

// --- AUTH ENDPOINTS ---

// Register User (Student / Teacher / Admin)
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role, schedule_preference, study_goal, courses, passcode, age, class: classVal, syllabus, board, father_name, mother_name, address, state } = req.body;

  const targetRole = role || 'student';

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const cleanEmail = email ? email.trim().toLowerCase() : '';

  // Bootstrapped Admin registration: passcode allowed ONLY for the first admin creation
  if (targetRole === 'admin') {
    try {
      const adminCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'admin'");
      const adminCount = parseInt(adminCountRes.rows[0]?.count || 0);

      if (adminCount > 0) {
        return res.status(400).json({ error: 'Administrative registration is disabled. An admin account has already been initialized.' });
      }

      if (passcode !== 'admin2026') {
        return res.status(400).json({ error: 'Invalid administrator bootstrap passcode.' });
      }
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database check failed during admin verification' });
    }
  }

  try {
    const emailCheck = await query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 4);
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Insert User
      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash, role, schedule_preference, study_goal, age, class, syllabus, board, father_name, mother_name, address, state) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) 
         RETURNING id, name, email, role, schedule_preference, study_goal, age, class, syllabus, board, father_name, mother_name, address, state;`,
        [
          name, 
          cleanEmail, 
          passwordHash, 
          targetRole, 
          targetRole === 'student' ? (schedule_preference || 'Flexible') : null, 
          targetRole === 'student' ? (study_goal || 'Deep Dive') : null,
          targetRole === 'student' ? (parseInt(age) || null) : null,
          targetRole === 'student' ? (classVal || null) : null,
          targetRole === 'student' ? (syllabus || null) : null,
          targetRole === 'student' ? (board || null) : null,
          targetRole === 'student' ? (father_name || null) : null,
          targetRole === 'student' ? (mother_name || null) : null,
          targetRole === 'student' ? (address || null) : null,
          targetRole === 'student' ? (state || null) : null
        ]
      );
      const user = userRes.rows[0];

      // Add Courses link depending on the role
      let userCourses = [];
      if (courses && Array.isArray(courses)) {
        if (targetRole === 'student') {
          for (const courseId of courses) {
            await client.query(
              'INSERT INTO user_courses (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
              [user.id, courseId]
            );
          }
          const coursesRes = await client.query(
            `SELECT c.id, c.course_code, c.course_name 
             FROM user_courses uc 
             JOIN courses c ON uc.course_id = c.id 
             WHERE uc.user_id = $1`,
            [user.id]
          );
          userCourses = coursesRes.rows;
        } else if (targetRole === 'teacher') {
          for (const courseId of courses) {
            await client.query(
              'INSERT INTO teacher_courses (teacher_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
              [user.id, courseId]
            );
          }
          const coursesRes = await client.query(
            `SELECT c.id, c.course_code, c.course_name 
             FROM teacher_courses tc 
             JOIN courses c ON tc.course_id = c.id 
             WHERE tc.teacher_id = $1`,
            [user.id]
          );
          userCourses = coursesRes.rows;
        }
      }

      await client.query('COMMIT');

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
      res.status(201).json({ 
        token, 
        user: {
          ...user,
          courses: userCourses
        } 
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// File Upload Endpoint (Images and Documents)
app.post('/api/upload', authenticateToken, async (req, res) => {
  const { fileName, fileType, fileData } = req.body;

  if (!fileName || !fileData) {
    return res.status(400).json({ error: 'fileName and fileData are required' });
  }

  try {
    // Decode base64 data URL
    const base64Data = fileData.replace(/^data:.*?;base64,/, "");
    const buffer = Buffer.from(base64Data, 'base64');

    // Create a unique safe filename
    const fileExt = path.extname(fileName);
    const uniqueId = crypto.randomBytes(16).toString('hex');
    const safeFileName = `${uniqueId}-${path.basename(fileName, fileExt).replace(/[^a-zA-Z0-9]/g, '_')}${fileExt}`;
    const filePath = path.join(uploadsDir, safeFileName);

    // Save file buffer to local disk
    fs.writeFileSync(filePath, buffer);

    const fileUrl = `/uploads/${safeFileName}`;
    res.json({ url: fileUrl });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// Update Profile Wizard Preferences (Student or Teacher)
app.post('/api/user/profile', authenticateToken, async (req, res) => {
  const { schedule_preference, study_goal, courses, name, age, class: classVal, syllabus, board, father_name, mother_name, address, state } = req.body;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (role === 'student') {
        // Update student preferences and profile details
        await client.query(
          `UPDATE users 
           SET schedule_preference = $1, study_goal = $2, age = $3, class = $4, syllabus = $5, board = $6, father_name = $7, mother_name = $8, address = $9, state = $10, name = $11
           WHERE id = $12`,
          [
            schedule_preference, 
            study_goal, 
            age ? parseInt(age) : null, 
            classVal || null, 
            syllabus || null, 
            board || null, 
            father_name || null, 
            mother_name || null, 
            address || null, 
            state || null, 
            name, 
            userId
          ]
        );

        // Clear existing student courses
        await client.query('DELETE FROM user_courses WHERE user_id = $1', [userId]);

        // Add new student courses
        if (courses && Array.isArray(courses)) {
          for (const courseId of courses) {
            await client.query(
              'INSERT INTO user_courses (user_id, course_id) VALUES ($1, $2);',
              [userId, courseId]
            );
          }
        }
      } else if (role === 'teacher') {
        // Teachers can update name too
        await client.query(
          `UPDATE users SET name = $1 WHERE id = $2`,
          [name, userId]
        );

        // Clear existing teacher courses
        await client.query('DELETE FROM teacher_courses WHERE teacher_id = $1', [userId]);

        // Add new teacher courses
        if (courses && Array.isArray(courses)) {
          for (const courseId of courses) {
            await client.query(
              'INSERT INTO teacher_courses (teacher_id, course_id) VALUES ($1, $2);',
              [userId, courseId]
            );
          }
        }
      }

      await client.query('COMMIT');
      res.json({ message: 'Profile updated successfully!' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Server error updating profile' });
  }
});

// Login User (Resolves Student/Teacher/Admin)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const cleanEmail = email ? email.trim().toLowerCase() : '';

  try {
    const userRes = await query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = userRes.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Load associated courses based on role
    let userCourses = [];
    if (user.role === 'student') {
      const coursesRes = await query(
        `SELECT c.id, c.course_code, c.course_name 
         FROM user_courses uc 
         JOIN courses c ON uc.course_id = c.id 
         WHERE uc.user_id = $1`,
        [user.id]
      );
      userCourses = coursesRes.rows;
    } else if (user.role === 'teacher') {
      const coursesRes = await query(
        `SELECT c.id, c.course_code, c.course_name 
         FROM teacher_courses tc 
         JOIN courses c ON tc.course_id = c.id 
         WHERE tc.teacher_id = $1`,
        [user.id]
      );
      userCourses = coursesRes.rows;
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        schedule_preference: user.schedule_preference,
        study_goal: user.study_goal,
        age: user.age,
        class: user.class,
        syllabus: user.syllabus,
        board: user.board,
        father_name: user.father_name,
        mother_name: user.mother_name,
        address: user.address,
        state: user.state,
        courses: userCourses,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Forgot Password Endpoint (Simulates Email Send via Console)
app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const cleanEmail = email ? email.trim().toLowerCase() : '';

  try {
    const userRes = await query('SELECT id, name FROM users WHERE email = $1', [cleanEmail]);
    if (userRes.rows.length === 0) {
      return res.json({ message: 'If that email is registered, recovery instructions have been sent.' });
    }

    const user = userRes.rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 3600000); // 1 hour validity

    await query(
      'UPDATE users SET reset_token = $1, reset_token_expiry = $2 WHERE id = $3',
      [token, expiry, user.id]
    );

    console.log(`
============================================================
📧 OUTGOING EMAIL (PASSWORD RECOVERY SIMULATOR)
To: ${cleanEmail}
Subject: EduSprout - Password Reset Request

Hi ${user.name},

You requested a password reset for your EduSprout account.
Please copy the link below and open it in your browser to recover your account:

http://localhost:3000/?action=reset-password&token=${token}&email=${encodeURIComponent(cleanEmail)}

If you did not request this, please ignore this email.
============================================================
    `);

    res.json({ message: 'Password recovery email sent. Check the backend server console log for the link!' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Server error during password recovery request' });
  }
});

// Reset Password Endpoint
app.post('/api/auth/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body;

  if (!email || !token || !newPassword) {
    return res.status(400).json({ error: 'Email, token, and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  const cleanEmail = email ? email.trim().toLowerCase() : '';

  try {
    const userRes = await query(
      `SELECT id FROM users 
       WHERE email = $1 
         AND reset_token = $2 
         AND reset_token_expiry > $3`,
      [cleanEmail, token, new Date()]
    );

    if (userRes.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired password reset link.' });
    }

    const userId = userRes.rows[0].id;
    const passwordHash = await bcrypt.hash(newPassword, 4);

    await query(
      `UPDATE users 
       SET password_hash = $1, reset_token = NULL, reset_token_expiry = NULL 
       WHERE id = $2`,
      [passwordHash, userId]
    );

    res.json({ message: 'Password updated successfully! You can now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Server error during password reset execution' });
  }
});

// --- COURSES ENDPOINTS ---
app.get('/api/courses', async (req, res) => {
  try {
    const resCourses = await query('SELECT * FROM courses ORDER BY course_code;');
    res.json(resCourses.rows);
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Server error fetching courses' });
  }
});

// --- STUDENT MATCHING ENDPOINT ---
app.get('/api/matches/:userId', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = parseInt(req.params.userId);

  if (req.user.id !== userId) {
    return res.status(403).json({ error: 'Unauthorized matches access' });
  }

  try {
    const userRes = await query('SELECT schedule_preference, study_goal FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { schedule_preference, study_goal } = userRes.rows[0];

    const matchQuery = `
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.schedule_preference, 
        u.study_goal,
        (CASE WHEN u.schedule_preference = $2 THEN 20 ELSE 0 END + 
         CASE WHEN u.study_goal = $3 THEN 20 ELSE 0 END) as match_score,
        (SELECT status FROM connection_requests WHERE (sender_id = $1 AND receiver_id = u.id)) as sent_status,
        (SELECT status FROM connection_requests WHERE (sender_id = u.id AND receiver_id = $1)) as received_status,
        (SELECT id FROM connection_requests WHERE (sender_id = $1 AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = $1)) as request_id
      FROM users u
      WHERE u.id != $1 AND u.role = 'student'
      ORDER BY match_score DESC;
    `;

    const matchesRes = await query(matchQuery, [userId, schedule_preference, study_goal]);

    const formattedMatches = matchesRes.rows.map(match => {
      const maxScoreBenchmark = 40;
      const matchPercentage = Math.min(100, Math.round((parseInt(match.match_score) / maxScoreBenchmark) * 100));
      
      let connectionStatus = 'none';
      if (match.sent_status === 'accepted' || match.received_status === 'accepted') {
        connectionStatus = 'accepted';
      } else if (match.sent_status === 'pending') {
        connectionStatus = 'pending_sent';
      } else if (match.received_status === 'pending') {
        connectionStatus = 'pending_received';
      }

      return {
        id: match.id,
        name: match.name,
        email: match.email,
        schedule_preference: match.schedule_preference,
        study_goal: match.study_goal,
        shared_course_count: 0,
        shared_courses: [],
        match_score: parseInt(match.match_score),
        match_percentage: matchPercentage,
        connectionStatus,
        requestId: match.request_id
      };
    });

    res.json(formattedMatches);
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ error: 'Server error calculating matches' });
  }
});

// --- CONNECTION REQUESTS & DIRECTORY ENDPOINTS ---

// Send a connection request
app.post('/api/connections/request', authenticateToken, requireRole(['student']), async (req, res) => {
  const senderId = req.user.id;
  const { peerId } = req.body;

  if (!peerId) {
    return res.status(400).json({ error: 'peerId is required' });
  }

  if (senderId === parseInt(peerId)) {
    return res.status(400).json({ error: 'Cannot connect with yourself' });
  }

  try {
    // Check if request already exists in either direction
    const checkQuery = `
      SELECT * FROM connection_requests 
      WHERE (sender_id = $1 AND receiver_id = $2) 
         OR (sender_id = $2 AND receiver_id = $1);
    `;
    const checkRes = await query(checkQuery, [senderId, peerId]);

    if (checkRes.rows.length > 0) {
      const existing = checkRes.rows[0];
      return res.status(400).json({ 
        error: 'Connection request already exists', 
        status: existing.status 
      });
    }

    // Create pending request
    await query(
      'INSERT INTO connection_requests (sender_id, receiver_id, status) VALUES ($1, $2, \'pending\');',
      [senderId, peerId]
    );

    res.status(201).json({ message: 'Connection request sent successfully!' });
  } catch (error) {
    console.error('Error sending connection request:', error);
    res.status(500).json({ error: 'Server error sending connection request' });
  }
});

// Fetch pending incoming requests
app.get('/api/connections/incoming', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;

  try {
    const incomingQuery = `
      SELECT cr.id as request_id, cr.created_at, u.id as sender_id, u.name as sender_name, u.email as sender_email, u.schedule_preference, u.study_goal
      FROM connection_requests cr
      JOIN users u ON cr.sender_id = u.id
      WHERE cr.receiver_id = $1 AND cr.status = 'pending'
      ORDER BY cr.created_at DESC;
    `;
    const incomingRes = await query(incomingQuery, [userId]);
    res.json(incomingRes.rows);
  } catch (error) {
    console.error('Error fetching incoming requests:', error);
    res.status(500).json({ error: 'Server error fetching incoming requests' });
  }
});

// Accept or Reject a connection request
app.post('/api/connections/respond', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;
  const { requestId, action } = req.body; // action: 'accept' or 'reject'

  if (!requestId || !action) {
    return res.status(400).json({ error: 'requestId and action are required' });
  }

  if (action !== 'accept' && action !== 'reject') {
    return res.status(400).json({ error: 'Invalid action, must be accept or reject' });
  }

  try {
    // Verify request exists and is for current user
    const checkQuery = 'SELECT * FROM connection_requests WHERE id = $1 AND receiver_id = $2;';
    const checkRes = await query(checkQuery, [requestId, userId]);

    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Connection request not found or unauthorized' });
    }

    const request = checkRes.rows[0];

    if (action === 'reject') {
      await query('DELETE FROM connection_requests WHERE id = $1;', [requestId]);
      return res.json({ message: 'Connection request rejected successfully' });
    }

    // Accept request
    await query('UPDATE connection_requests SET status = \'accepted\' WHERE id = $1;', [requestId]);
    
    // Automatically create a chat room for their first mutual course
    const senderId = request.sender_id;
    const mutualCoursesQuery = `
      SELECT uc1.course_id 
      FROM user_courses uc1
      JOIN user_courses uc2 ON uc1.course_id = uc2.course_id
      WHERE uc1.user_id = $1 AND uc2.user_id = $2
      LIMIT 1;
    `;
    const mutualCoursesRes = await query(mutualCoursesQuery, [userId, senderId]);

    if (mutualCoursesRes.rows.length > 0) {
      const courseId = mutualCoursesRes.rows[0].course_id;

      // Check if chat room already exists
      const checkRoomQuery = `
        SELECT cr.id 
        FROM chat_rooms cr
        JOIN chat_room_members crm1 ON cr.id = crm1.room_id AND crm1.user_id = $1
        JOIN chat_room_members crm2 ON cr.id = crm2.room_id AND crm2.user_id = $2
        WHERE cr.course_id = $3;
      `;
      const checkRoomRes = await query(checkRoomQuery, [userId, senderId, courseId]);

      if (checkRoomRes.rows.length === 0) {
        // Create chat room
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const roomRes = await client.query(
            'INSERT INTO chat_rooms (course_id) VALUES ($1) RETURNING id;',
            [courseId]
          );
          const roomId = roomRes.rows[0].id;
          await client.query(
            'INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2), ($1, $3);',
            [roomId, userId, senderId]
          );
          await client.query('COMMIT');
        } catch (err) {
          await client.query('ROLLBACK');
          console.error('Error creating auto chat room:', err);
        } finally {
          client.release();
        }
      }
    }

    res.json({ message: 'Connection request accepted successfully!' });
  } catch (error) {
    console.error('Error responding to connection request:', error);
    res.status(500).json({ error: 'Server error responding to connection request' });
  }
});

// Get other registered students with connection status
app.get('/api/students', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;

  try {
    // Get all registered students except current user
    const studentsQuery = `
      SELECT 
        u.id, 
        u.name, 
        u.email, 
        u.schedule_preference, 
        u.study_goal,
        (
          SELECT status FROM connection_requests 
          WHERE (sender_id = $1 AND receiver_id = u.id)
        ) as sent_status,
        (
          SELECT status FROM connection_requests 
          WHERE (sender_id = u.id AND receiver_id = $1)
        ) as received_status,
        (
          SELECT id FROM connection_requests
          WHERE (sender_id = $1 AND receiver_id = u.id)
             OR (sender_id = u.id AND receiver_id = $1)
        ) as request_id,
        (
          SELECT ARRAY_AGG(json_build_object('id', c.id, 'code', c.course_code, 'name', c.course_name))
          FROM user_courses uc
          JOIN courses c ON uc.course_id = c.id
          WHERE uc.user_id = u.id
        ) as enrolled_courses
      FROM users u
      WHERE u.id != $1 AND u.role = 'student'
        AND EXISTS (SELECT 1 FROM user_courses uc WHERE uc.user_id = u.id)
      ORDER BY u.name;
    `;
    const studentsRes = await query(studentsQuery, [userId]);

    const formattedStudents = studentsRes.rows.map(student => {
      let connectionStatus = 'none';
      if (student.sent_status === 'accepted' || student.received_status === 'accepted') {
        connectionStatus = 'accepted';
      } else if (student.sent_status === 'pending') {
        connectionStatus = 'pending_sent';
      } else if (student.received_status === 'pending') {
        connectionStatus = 'pending_received';
      }

      let enrolledCoursesParsed = [];
      if (typeof student.enrolled_courses === 'string' && student.enrolled_courses.trim() !== '') {
        try {
          enrolledCoursesParsed = JSON.parse(student.enrolled_courses);
        } catch (e) {
          console.error("Failed to parse enrolled courses JSON:", e);
        }
      } else if (Array.isArray(student.enrolled_courses)) {
        enrolledCoursesParsed = student.enrolled_courses;
      }

      return {
        id: student.id,
        name: student.name,
        email: student.email,
        schedule_preference: student.schedule_preference,
        study_goal: student.study_goal,
        connectionStatus,
        requestId: student.request_id,
        enrolled_courses: enrolledCoursesParsed
      };
    });

    res.json(formattedStudents);
  } catch (error) {
    console.error('Error fetching student roster:', error);
    res.status(500).json({ error: 'Server error fetching student roster' });
  }
});

// --- STUDY TASKS (DAILY CHECKLIST) ENDPOINTS ---

// Fetch tasks for the current user
app.get('/api/tasks', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;
  try {
    const tasksRes = await query(
      'SELECT id, task_text, is_completed, created_at FROM study_tasks WHERE user_id = $1 ORDER BY created_at DESC;',
      [userId]
    );
    const formatted = tasksRes.rows.map(t => ({
      id: t.id,
      task_text: t.task_text,
      is_completed: t.is_completed === 1 || t.is_completed === true,
      created_at: t.created_at
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Server error fetching tasks' });
  }
});

// Create a new task
app.post('/api/tasks', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;
  const { task_text } = req.body;

  if (!task_text || !task_text.trim()) {
    return res.status(400).json({ error: 'Task text is required' });
  }

  try {
    const insertRes = await query(
      'INSERT INTO study_tasks (user_id, task_text, is_completed) VALUES ($1, $2, 0) RETURNING *;',
      [userId, task_text.trim()]
    );
    res.status(201).json(insertRes.rows[0]);
  } catch (error) {
    console.error('Error creating study task:', error);
    res.status(500).json({ error: 'Server error creating study task' });
  }
});

// Toggle task completion
app.put('/api/tasks/:id', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;
  const taskId = req.params.id;
  const { is_completed } = req.body;

  try {
    const checkRes = await query('SELECT * FROM study_tasks WHERE id = $1 AND user_id = $2;', [taskId, userId]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const updatedValue = is_completed ? 1 : 0;
    const updateRes = await query(
      'UPDATE study_tasks SET is_completed = $1 WHERE id = $2 RETURNING *;',
      [updatedValue, taskId]
    );

    res.json(updateRes.rows[0]);
  } catch (error) {
    console.error('Error updating study task:', error);
    res.status(500).json({ error: 'Server error updating study task' });
  }
});

// Delete task
app.delete('/api/tasks/:id', authenticateToken, requireRole(['student']), async (req, res) => {
  const userId = req.user.id;
  const taskId = req.params.id;

  try {
    const checkRes = await query('SELECT * FROM study_tasks WHERE id = $1 AND user_id = $2;', [taskId, userId]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    await query('DELETE FROM study_tasks WHERE id = $1;', [taskId]);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting study task:', error);
    res.status(500).json({ error: 'Server error deleting study task' });
  }
});

// --- CHAT ROOMS ENDPOINTS ---

// Create/Open chat room for a specific course
app.post('/api/chat-rooms', authenticateToken, async (req, res) => {
  const { courseId, peerId } = req.body;
  const userId = req.user.id;

  if (!courseId || !peerId) {
    return res.status(400).json({ error: 'courseId and peerId are required' });
  }

  try {
    // Check if they are connected (only for students, teachers bypass this check)
    if (req.user.role === 'student') {
      const connCheck = await query(
        `SELECT 1 FROM connection_requests 
         WHERE ((sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1))
           AND status = 'accepted';`,
        [userId, peerId]
      );
      if (connCheck.rows.length === 0) {
        return res.status(403).json({ error: 'You must be connected with this peer to open a study chat room' });
      }
    }

    // Check if chat room already exists
    const checkRoomQuery = `
      SELECT cr.id 
      FROM chat_rooms cr
      JOIN chat_room_members crm1 ON cr.id = crm1.room_id AND crm1.user_id = $1
      JOIN chat_room_members crm2 ON cr.id = crm2.room_id AND crm2.user_id = $2
      WHERE cr.course_id = $3;
    `;
    const checkRoomRes = await query(checkRoomQuery, [userId, peerId, courseId]);

    if (checkRoomRes.rows.length > 0) {
      return res.json({ roomId: checkRoomRes.rows[0].id });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const roomRes = await client.query(
        'INSERT INTO chat_rooms (course_id) VALUES ($1) RETURNING id;',
        [courseId]
      );
      const roomId = roomRes.rows[0].id;

      await client.query(
        'INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2), ($1, $3);',
        [roomId, userId, peerId]
      );

      // Automatically enroll both users in the course if not already enrolled
      await client.query(
        'INSERT INTO user_courses (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
        [userId, courseId]
      );
      await client.query(
        'INSERT INTO user_courses (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
        [peerId, courseId]
      );

      await client.query('COMMIT');
      res.status(201).json({ roomId });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error creating chat room:', error);
    res.status(500).json({ error: 'Server error creating chat room' });
  }
});

// Get user's active chat rooms (or rooms instructed by teacher)
app.get('/api/chat-rooms', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let queryText = '';
    let params = [userId];

    if (role === 'student') {
      queryText = `
        SELECT 
          cr.id as room_id,
          cr.created_at,
          c.id as course_id,
          c.course_code,
          c.course_name,
          (
            SELECT string_agg(u.name, ' & ') 
            FROM chat_room_members crm 
            JOIN users u ON crm.user_id = u.id
            WHERE crm.room_id = cr.id AND crm.user_id != $1
          ) as peer_name,
          '' as peer_schedule_preference,
          '' as peer_study_goal,
          (
            SELECT message_text 
            FROM messages m 
            WHERE m.room_id = cr.id 
            ORDER BY m.sent_at DESC 
            LIMIT 1
          ) as last_message,
          (
            SELECT sent_at 
            FROM messages m 
            WHERE m.room_id = cr.id 
            ORDER BY m.sent_at DESC 
            LIMIT 1
          ) as last_message_time
        FROM chat_rooms cr
        JOIN courses c ON cr.course_id = c.id
        JOIN chat_room_members crm1 ON cr.id = crm1.room_id AND crm1.user_id = $1
        ORDER BY last_message_time DESC NULLS LAST, cr.created_at DESC;
      `;
    } else if (role === 'teacher') {
      // Teachers get active rooms related to the courses they teach
      queryText = `
        SELECT 
          cr.id as room_id,
          cr.created_at,
          c.id as course_id,
          c.course_code,
          c.course_name,
          (
            SELECT string_agg(u.name, ' & ') 
            FROM chat_room_members crm 
            JOIN users u ON crm.user_id = u.id
            WHERE crm.room_id = cr.id
          ) as peer_name,
          'Teacher Observer' as peer_schedule_preference,
          'Course Support' as peer_study_goal,
          (
            SELECT message_text 
            FROM messages m 
            WHERE m.room_id = cr.id 
            ORDER BY m.sent_at DESC 
            LIMIT 1
          ) as last_message,
          (
            SELECT sent_at 
            FROM messages m 
            WHERE m.room_id = cr.id 
            ORDER BY m.sent_at DESC 
            LIMIT 1
          ) as last_message_time
        FROM chat_rooms cr
        JOIN courses c ON cr.course_id = c.id
        JOIN teacher_courses tc ON cr.course_id = tc.course_id AND tc.teacher_id = $1
        ORDER BY last_message_time DESC NULLS LAST, cr.created_at DESC;
      `;
    } else {
      return res.status(403).json({ error: 'Admins do not access chat list directly' });
    }

    // Execute SQLite-safe translations inside db.js wrapper automatically
    const chatRoomsRes = await query(queryText, params);
    
    // Convert SQLite string aggregation or cleanup if required
    const cleanedRooms = chatRoomsRes.rows.map(room => {
      // In SQLite, string_agg in Postgres is group_concat. Our SQL translation handles general things,
      // but to support SQLite group_concat if needed: the query uses Postgres-specific syntax.
      // If we are in SQLite, teachers might see string_agg failing unless handled.
      // Let's modify the string_agg dynamically inside SQLite query logic in db.js!
      // But we can also clean the result here.
      return {
        ...room,
        // Fallback for teacher's display or AI Tutor rooms
        peer_name: room.peer_name || (role === 'student' ? '🤖 AI Tutor' : 'Student Study Room'),
      };
    });

    res.json(cleanedRooms);
  } catch (error) {
    console.error('Error fetching chat rooms:', error);
    res.status(500).json({ error: 'Server error fetching chat rooms' });
  }
});

// Get messages in room
app.get('/api/chat-rooms/:roomId/messages', authenticateToken, async (req, res) => {
  const { roomId } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    // If student, check chat membership.
    // If teacher, check if they teach the course associated with this room.
    if (role === 'student') {
      const memberCheck = await query(
        'SELECT 1 FROM chat_room_members WHERE room_id = $1 AND user_id = $2',
        [roomId, userId]
      );
      if (memberCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Unauthorized chat room access' });
      }
    } else if (role === 'teacher') {
      const teacherCheck = await query(
        `SELECT 1 FROM chat_rooms cr 
         JOIN teacher_courses tc ON cr.course_id = tc.course_id 
         WHERE cr.id = $1 AND tc.teacher_id = $2`,
        [roomId, userId]
      );
      if (teacherCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Unauthorized: You do not instruct this course' });
      }
    }

    const messagesQuery = `
      SELECT 
        m.id,
        m.room_id,
        m.sender_id,
        m.message_text,
        m.attachment_url,
        m.sent_at,
        COALESCE(u.name, '🤖 AI Tutor') as sender_name
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.id
      WHERE m.room_id = $1
      ORDER BY m.sent_at ASC;
    `;

    const messagesRes = await query(messagesQuery, [roomId]);
    res.json(messagesRes.rows);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Server error fetching messages' });
  }
});

// Join teacher to room observer
app.post('/api/chat-rooms/:roomId/join-observer', authenticateToken, requireRole(['teacher']), async (req, res) => {
  const { roomId } = req.params;
  const userId = req.user.id;

  try {
    // Add teacher to chat_room_members if they teach the course
    const courseRes = await query(
      `SELECT cr.course_id FROM chat_rooms cr 
       JOIN teacher_courses tc ON cr.course_id = tc.course_id 
       WHERE cr.id = $1 AND tc.teacher_id = $2`,
      [roomId, userId]
    );

    if (courseRes.rows.length === 0) {
      return res.status(403).json({ error: 'You do not teach this course' });
    }

    // Insert observer into membership table
    await query(
      'INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
      [roomId, userId]
    );

    res.json({ success: true, message: 'Joined room as observer' });
  } catch (err) {
    console.error('Observer join error:', err);
    res.status(500).json({ error: 'Server error joining room' });
  }
});



// Invite a classmate to a study group
app.post('/api/chat-rooms/:roomId/members', authenticateToken, requireRole(['student']), async (req, res) => {
  const { roomId } = req.params;
  const { peerId } = req.body;
  const userId = req.user.id;

  if (!peerId) {
    return res.status(400).json({ error: 'peerId is required' });
  }

  try {
    // 1. Verify current user is already a member of the room
    const memberCheck = await query(
      'SELECT 1 FROM chat_room_members WHERE room_id = $1 AND user_id = $2;',
      [roomId, userId]
    );
    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'You are not a member of this chat room' });
    }

    // 2. Fetch room details (course_id)
    const roomRes = await query('SELECT course_id FROM chat_rooms WHERE id = $1;', [roomId]);
    if (roomRes.rows.length === 0) {
      return res.status(404).json({ error: 'Chat room not found' });
    }
    const courseId = roomRes.rows[0].course_id;

    // 3. Verify target peer is enrolled in the same course
    const enrollCheck = await query(
      'SELECT 1 FROM user_courses WHERE user_id = $1 AND course_id = $2;',
      [peerId, courseId]
    );
    if (enrollCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Invited student is not enrolled in this course' });
    }

    // 4. Verify group size does not exceed 4 members
    const sizeCheck = await query('SELECT COUNT(*) as count FROM chat_room_members WHERE room_id = $1;', [roomId]);
    const currentSize = parseInt(sizeCheck.rows[0]?.count || 0);
    if (currentSize >= 4) {
      return res.status(400).json({ error: 'Study group is already at its maximum capacity of 4 members' });
    }

    // 5. Check if peer is already in the room
    const peerCheck = await query(
      'SELECT 1 FROM chat_room_members WHERE room_id = $1 AND user_id = $2;',
      [roomId, peerId]
    );
    if (peerCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Student is already a member of this study group' });
    }

    // 6. Insert new member
    await query(
      'INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2);',
      [roomId, peerId]
    );

    // 7. Get peer's name to insert a system message
    const peerNameRes = await query('SELECT name FROM users WHERE id = $1;', [peerId]);
    const peerName = peerNameRes.rows[0]?.name || 'Classmate';

    // Insert system message
    const sysMsgRes = await query(
      `INSERT INTO messages (room_id, sender_id, message_text) 
       VALUES ($1, $2, $3) RETURNING id, sent_at;`,
      [roomId, userId, `📢 SYSTEM: ${peerName} has joined the study group.`]
    );

    const { id: msgId, sent_at: sentAt } = sysMsgRes.rows[0];

    // Broadcast system message to chat room WebSockets
    io.to(roomId).emit('receive_message', {
      id: msgId,
      room_id: roomId,
      sender_id: userId,
      sender_name: 'SYSTEM',
      message_text: `📢 SYSTEM: ${peerName} has joined the study group.`,
      sent_at: sentAt
    });

    res.json({ success: true, message: 'Classmate added to group chat successfully!' });
  } catch (error) {
    console.error('Error inviting member to group:', error);
    res.status(500).json({ error: 'Server error inviting group member' });
  }
});

// List all members of a study group
app.get('/api/chat-rooms/:roomId/members', authenticateToken, async (req, res) => {
  const { roomId } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    // Verify membership (or teacher observation rights)
    if (role === 'student') {
      const memberCheck = await query(
        'SELECT 1 FROM chat_room_members WHERE room_id = $1 AND user_id = $2;',
        [roomId, userId]
      );
      if (memberCheck.rows.length === 0) {
        return res.status(403).json({ error: 'You are not a member of this chat room' });
      }
    } else if (role === 'teacher') {
      const teacherCheck = await query(
        `SELECT 1 FROM chat_rooms cr 
         JOIN teacher_courses tc ON cr.course_id = tc.course_id 
         WHERE cr.id = $1 AND tc.teacher_id = $2;`,
        [roomId, userId]
      );
      if (teacherCheck.rows.length === 0) {
        return res.status(403).json({ error: 'You do not teach this course' });
      }
    }

    const membersQuery = `
      SELECT u.id, u.name, u.email, u.role, u.schedule_preference, u.study_goal
      FROM chat_room_members crm
      JOIN users u ON crm.user_id = u.id
      WHERE crm.room_id = $1
      ORDER BY u.name;
    `;
    const membersRes = await query(membersQuery, [roomId]);
    res.json(membersRes.rows);
  } catch (error) {
    console.error('Error fetching chat room members:', error);
    res.status(500).json({ error: 'Server error fetching group members' });
  }
});

// --- TEACHER ENDPOINTS ---
app.get('/api/teacher/dashboard', authenticateToken, requireRole(['teacher']), async (req, res) => {
  const teacherId = req.user.id;

  try {
    // 1. Get courses taught
    const coursesRes = await query(
      `SELECT c.id, c.course_code, c.course_name 
       FROM teacher_courses tc 
       JOIN courses c ON tc.course_id = c.id 
       WHERE tc.teacher_id = $1`,
      [teacherId]
    );
    const courses = coursesRes.rows;

    // 2. Get students roster in those courses
    const studentsRes = await query(
      `SELECT DISTINCT u.id, u.name, u.email, u.schedule_preference, u.study_goal, c.course_code 
       FROM users u 
       JOIN user_courses uc ON u.id = uc.user_id 
       JOIN courses c ON uc.course_id = c.id
       JOIN teacher_courses tc ON uc.course_id = tc.course_id 
       WHERE tc.teacher_id = $1 AND u.role = 'student'
       ORDER BY u.name`,
      [teacherId]
    );

    // 3. Get total active chat rooms counts for taught courses
    const roomsCountRes = await query(
      `SELECT COUNT(cr.id) as count 
       FROM chat_rooms cr
       JOIN teacher_courses tc ON cr.course_id = tc.course_id
       WHERE tc.teacher_id = $1`,
      [teacherId]
    );

    res.json({
      courses,
      students: studentsRes.rows,
      stats: {
        coursesCount: courses.length,
        studentsCount: studentsRes.rows.length,
        chatRoomsCount: parseInt(roomsCountRes.rows[0]?.count || 0)
      }
    });
  } catch (error) {
    console.error('Teacher dashboard fetch error:', error);
    res.status(500).json({ error: 'Server error loading teacher dashboard data' });
  }
});

// Broadcast announcement to all rooms of a course
app.post('/api/teacher/broadcast', authenticateToken, requireRole(['teacher']), async (req, res) => {
  const { courseId, messageText } = req.body;
  const teacherId = req.user.id;

  if (!courseId || !messageText) {
    return res.status(400).json({ error: 'courseId and messageText are required' });
  }

  try {
    // 1. Verify teacher instructs this course
    const teachRes = await query(
      'SELECT 1 FROM teacher_courses WHERE teacher_id = $1 AND course_id = $2',
      [teacherId, courseId]
    );
    if (teachRes.rows.length === 0) {
      return res.status(403).json({ error: 'You do not teach this course' });
    }

    // 2. Fetch all active chat rooms for this course
    const roomsRes = await query('SELECT id FROM chat_rooms WHERE course_id = $1', [courseId]);
    const rooms = roomsRes.rows;

    if (rooms.length === 0) {
      return res.json({ message: 'No active chat rooms to broadcast to.' });
    }

    // 3. Add announcement message to all rooms
    const teacherNameRes = await query('SELECT name FROM users WHERE id = $1', [teacherId]);
    const teacherName = teacherNameRes.rows[0].name;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      for (const room of rooms) {
        // Ensure teacher is a member so socket listeners/history fetch works securely
        await client.query(
          'INSERT INTO chat_room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;',
          [room.id, teacherId]
        );

        // Insert message
        const msgRes = await client.query(
          `INSERT INTO messages (room_id, sender_id, message_text) 
           VALUES ($1, $2, $3) RETURNING id, sent_at;`,
          [room.id, teacherId, `📢 ANNOUNCEMENT: ${messageText}`]
        );

        const { id: messageId, sent_at: sentAt } = msgRes.rows[0];

        // Broadcast to WebSocket clients in room
        io.to(room.id).emit('receive_message', {
          id: messageId,
          room_id: room.id,
          sender_id: teacherId,
          sender_name: teacherName,
          message_text: `📢 ANNOUNCEMENT: ${messageText}`,
          sent_at: sentAt,
        });
      }

      await client.query('COMMIT');
      res.json({ message: `Successfully broadcasted announcement to ${rooms.length} chat rooms.` });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Teacher broadcast error:', error);
    res.status(500).json({ error: 'Server error processing broadcast' });
  }
});

// --- ADMIN ENDPOINTS ---
app.get('/api/admin/dashboard', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    // 1. Get totals
    const studentsCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'student'");
    const teachersCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'");
    const coursesCountRes = await query("SELECT COUNT(*) as count FROM courses");
    const messagesCountRes = await query("SELECT COUNT(*) as count FROM messages");

    // 2. Get user lists
    const usersRes = await query(
      `SELECT id, name, email, role, schedule_preference, study_goal 
       FROM users 
       ORDER BY role, name`
    );

    // 3. Get courses list with enrollment stats
    const coursesRes = await query(
      `SELECT c.id, c.course_code, c.course_name,
        (SELECT COUNT(*) FROM user_courses uc WHERE uc.course_id = c.id) as student_count,
        (SELECT COUNT(*) FROM teacher_courses tc WHERE tc.course_id = c.id) as teacher_count
       FROM courses c
       ORDER BY c.course_code`
    );

    res.json({
      users: usersRes.rows,
      courses: coursesRes.rows,
      stats: {
        students: parseInt(studentsCountRes.rows[0].count),
        teachers: parseInt(teachersCountRes.rows[0].count),
        courses: parseInt(coursesCountRes.rows[0].count),
        messages: parseInt(messagesCountRes.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Server error fetching admin dashboard data' });
  }
});

// Add course
app.post('/api/admin/courses', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { course_code, course_name } = req.body;

  if (!course_code || !course_name) {
    return res.status(400).json({ error: 'course_code and course_name are required' });
  }

  try {
    const codeCheck = await query('SELECT id FROM courses WHERE course_code = $1', [course_code]);
    if (codeCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Course code already exists' });
    }

    const insertRes = await query(
      'INSERT INTO courses (course_code, course_name) VALUES ($1, $2) RETURNING *;',
      [course_code, course_name]
    );

    res.status(201).json(insertRes.rows[0]);
  } catch (error) {
    console.error('Error adding course:', error);
    res.status(500).json({ error: 'Server error adding course' });
  }
});

// Delete user
app.delete('/api/admin/users/:userId', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { userId } = req.params;

  try {
    const userRes = await query('SELECT role FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (userRes.rows[0].role === 'admin') {
      return res.status(400).json({ error: 'Cannot delete admin users' });
    }

    await query('DELETE FROM users WHERE id = $1', [userId]);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Server error deleting user' });
  }
});

// Delete course
app.delete('/api/admin/courses/:courseId', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { courseId } = req.params;

  try {
    const courseRes = await query('SELECT id FROM courses WHERE id = $1', [courseId]);
    if (courseRes.rows.length === 0) {
      return res.status(404).json({ error: 'Course not found' });
    }

    await query('DELETE FROM courses WHERE id = $1', [courseId]);
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ error: 'Server error deleting course' });
  }
});

// --- AI DOUBT SOLVER ENDPOINT ---
app.post('/api/doubt-solver/solve', authenticateToken, (req, res) => {
  const { questionText, fileName, fileType } = req.body;

  const result = getDoubtAnswer(questionText, fileName, fileType);
  const { subject, title, explanation, importantQuestions } = result;

  res.json({
    subject,
    title,
    explanation,
    importantQuestions
  });
});

// --- WEBSOCKETS (Socket.io) EVENTS ---
const activeVoiceUsers = {}; // roomId -> Array of { userId, name, isMuted, socketId }

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);
  });

  socket.on('send_message', async ({ roomId, senderId, text, attachmentUrl }) => {
    if (!roomId || !senderId) return;
    if (!text && !attachmentUrl) return;

    try {
      const insertQuery = `
        INSERT INTO messages (room_id, sender_id, message_text, attachment_url) 
        VALUES ($1, $2, $3, $4) 
        RETURNING id, sent_at;
      `;
      const res = await query(insertQuery, [roomId, senderId, text || '', attachmentUrl || null]);
      const { id: messageId, sent_at: sentAt } = res.rows[0];

      const userRes = await query('SELECT name FROM users WHERE id = $1', [senderId]);
      const senderName = userRes.rows[0]?.name || 'Unknown';

      io.to(roomId).emit('receive_message', {
        id: messageId,
        room_id: roomId,
        sender_id: senderId,
        sender_name: senderName,
        message_text: text || '',
        attachment_url: attachmentUrl || null,
        sent_at: sentAt,
      });

      console.log(`Room ${roomId}: Message sent by user ${senderId} - "${text || ''}" with attachment: ${attachmentUrl}`);

    } catch (error) {
      console.error('Failed to process message in socket event:', error);
    }
  });

  // --- Voice Call Socket Handlers ---
  socket.on('get_voice_users', (roomId) => {
    if (!roomId) return;
    socket.emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] || [] });
  });

  socket.on('join_voice', ({ roomId, user }) => {
    if (!roomId || !user || !user.id || !user.name) return;

    if (!activeVoiceUsers[roomId]) {
      activeVoiceUsers[roomId] = [];
    }

    const existingIndex = activeVoiceUsers[roomId].findIndex(u => u.userId === user.id);
    if (existingIndex > -1) {
      activeVoiceUsers[roomId][existingIndex] = {
        userId: user.id,
        name: user.name,
        isMuted: activeVoiceUsers[roomId][existingIndex].isMuted,
        socketId: socket.id
      };
    } else {
      activeVoiceUsers[roomId].push({
        userId: user.id,
        name: user.name,
        isMuted: false,
        socketId: socket.id
      });
    }



    io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
    console.log(`User ${user.name} (ID: ${user.id}) joined voice call in room ${roomId}`);
  });

  socket.on('leave_voice', ({ roomId, userId }) => {
    if (!roomId || !userId) return;

    if (activeVoiceUsers[roomId]) {
      activeVoiceUsers[roomId] = activeVoiceUsers[roomId].filter(u => u.userId !== userId);
      

      
      io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
      console.log(`User ${userId} left voice call in room ${roomId}`);
    }
  });

  socket.on('toggle_mute', ({ roomId, userId, isMuted }) => {
    if (!roomId || !userId) return;

    if (activeVoiceUsers[roomId]) {
      const userIndex = activeVoiceUsers[roomId].findIndex(u => u.userId === userId);
      if (userIndex > -1) {
        activeVoiceUsers[roomId][userIndex].isMuted = isMuted;
        io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
        console.log(`User ${userId} mute status changed to ${isMuted} in room ${roomId}`);
      }
    }
  });

  // --- AI Voice Tutor Socket Events ---
  socket.on('join_voice_ai', ({ roomId }) => {
    if (!roomId) return;

    if (!activeVoiceUsers[roomId]) {
      activeVoiceUsers[roomId] = [];
    }

    const aiExists = activeVoiceUsers[roomId].some(u => u.userId === 'ai_tutor');
    if (!aiExists) {
      activeVoiceUsers[roomId].push({
        userId: 'ai_tutor',
        name: '🤖 AI Tutor',
        isMuted: false,
        socketId: 'ai_socket'
      });
      io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
      console.log(`AI Tutor joined voice call in room ${roomId}`);
    }
  });

  socket.on('leave_voice_ai', ({ roomId }) => {
    if (!roomId) return;

    if (activeVoiceUsers[roomId]) {
      activeVoiceUsers[roomId] = activeVoiceUsers[roomId].filter(u => u.userId !== 'ai_tutor');
      io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
      io.to(roomId).emit('ai_speak_transcript', { roomId, text: '' }); // Clear transcript
      console.log(`AI Tutor left voice call in room ${roomId}`);
    }
  });

  socket.on('ai_request_speech', ({ roomId, questionText }) => {
    if (!roomId || !questionText) return;

    let text = '';
    if (questionText.includes('--- EXPLANATION ---')) {
      // It is already a formatted explanation block! Let's read it directly.
      text = questionText
        .replace(/🤖 AI Doubt Solver.*\n/g, '')
        .replace(/Topic:.*\n/g, '')
        .replace(/--- EXPLANATION ---/g, 'Here is the step-by-step explanation:')
        .replace(/--- IMPORTANT QUESTION ---/g, 'Important study question:')
        .replace(/\n+/g, ' ')
        .trim();
    } else {
      const result = getDoubtAnswer(questionText, null, null);
      text = `Alright, let's look at ${result.title}. `;
      result.explanation.forEach((step, idx) => {
        text += `Step ${idx + 1}: ${step} `;
      });
      if (result.importantQuestions && result.importantQuestions.length > 0) {
        text += ` Here is a study question: ${result.importantQuestions[0].question} Answer: ${result.importantQuestions[0].answer}`;
      }
    }

    // Broadcast transcript to all clients in room
    io.to(roomId).emit('ai_speak_transcript', { roomId, text });
    console.log(`AI Tutor explaining query: "${questionText}" in room ${roomId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
    
    // Automatically clean up user from any voice calls
    for (const roomId in activeVoiceUsers) {
      const originalLength = activeVoiceUsers[roomId].length;
      activeVoiceUsers[roomId] = activeVoiceUsers[roomId].filter(u => u.socketId !== socket.id);
      
      if (activeVoiceUsers[roomId].length !== originalLength) {
        io.to(roomId).emit('voice_users_updated', { roomId, users: activeVoiceUsers[roomId] });
        console.log(`Cleaned up socket ${socket.id} from voice call in room ${roomId}`);
      }
    }
  });
});

// --- TRANSLATION SUPPORT FOR SQLITE group_concat ---
// We overwrite the query translator inside db.js to handle string_agg and Group concat
// This ensures teachers dashboard can merge user names correctly.

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
