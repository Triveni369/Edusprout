import pool from './db.js';
import bcrypt from 'bcryptjs';

async function setup() {
  console.log('Starting Database Schema Creation with Role Support & Drawer Tables...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Drop tables if they exist in reverse dependency order
    console.log('Dropping existing tables if any...');
    await client.query('DROP TABLE IF EXISTS messages CASCADE;');
    await client.query('DROP TABLE IF EXISTS chat_room_members CASCADE;');
    await client.query('DROP TABLE IF EXISTS chat_rooms CASCADE;');
    await client.query('DROP TABLE IF EXISTS teacher_courses CASCADE;');
    await client.query('DROP TABLE IF EXISTS user_courses CASCADE;');
    await client.query('DROP TABLE IF EXISTS connection_requests CASCADE;');
    await client.query('DROP TABLE IF EXISTS study_tasks CASCADE;');
    await client.query('DROP TABLE IF EXISTS courses CASCADE;');
    await client.query('DROP TABLE IF EXISTS users CASCADE;');

    // 1. Create users table with role column
    console.log('Creating users table...');
    await client.query(`
      CREATE TABLE users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(100) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          role VARCHAR(20) NOT NULL DEFAULT 'student', -- 'student', 'teacher', 'admin'
          schedule_preference VARCHAR(50),             -- 'Morning Person', 'Night Owl', 'Flexible'
          study_goal VARCHAR(50),                       -- 'Exam Prep', 'Homework Help', 'Deep Dive'
          age INT,
          class VARCHAR(50),
          syllabus VARCHAR(100),
          board VARCHAR(50),
          father_name VARCHAR(100),
          mother_name VARCHAR(100),
          address TEXT,
          state VARCHAR(100),
          reset_token VARCHAR(255),
          reset_token_expiry TIMESTAMP
      );
    `);

    // 2. Create courses table
    console.log('Creating courses table...');
    await client.query(`
      CREATE TABLE courses (
          id SERIAL PRIMARY KEY,
          course_code VARCHAR(20) UNIQUE NOT NULL,
          course_name VARCHAR(100) NOT NULL
      );
    `);

    // 3. Create user_courses (students joining courses)
    console.log('Creating user_courses table...');
    await client.query(`
      CREATE TABLE user_courses (
          user_id INT REFERENCES users(id) ON DELETE CASCADE,
          course_id INT REFERENCES courses(id) ON DELETE CASCADE,
          PRIMARY KEY (user_id, course_id)
      );
    `);

    // 4. Create teacher_courses (teachers instructing courses)
    console.log('Creating teacher_courses table...');
    await client.query(`
      CREATE TABLE teacher_courses (
          teacher_id INT REFERENCES users(id) ON DELETE CASCADE,
          course_id INT REFERENCES courses(id) ON DELETE CASCADE,
          PRIMARY KEY (teacher_id, course_id)
      );
    `);

    // 5. Create connection_requests
    console.log('Creating connection_requests table...');
    await client.query(`
      CREATE TABLE connection_requests (
          id SERIAL PRIMARY KEY,
          sender_id INT REFERENCES users(id) ON DELETE CASCADE,
          receiver_id INT REFERENCES users(id) ON DELETE CASCADE,
          status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(sender_id, receiver_id)
      );
    `);

    // 6. Create study_tasks
    console.log('Creating study_tasks table...');
    await client.query(`
      CREATE TABLE study_tasks (
          id SERIAL PRIMARY KEY,
          user_id INT REFERENCES users(id) ON DELETE CASCADE,
          task_text VARCHAR(255) NOT NULL,
          is_completed BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. Create chat_rooms
    console.log('Creating chat_rooms table...');
    await client.query(`
      CREATE TABLE chat_rooms (
          id SERIAL PRIMARY KEY,
          course_id INT REFERENCES courses(id),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 8. Create chat_room_members
    console.log('Creating chat_room_members table...');
    await client.query(`
      CREATE TABLE chat_room_members (
          room_id INT REFERENCES chat_rooms(id) ON DELETE CASCADE,
          user_id INT REFERENCES users(id) ON DELETE CASCADE,
          PRIMARY KEY (room_id, user_id)
      );
    `);

    // 9. Create messages
    console.log('Creating messages table...');
    await client.query(`
      CREATE TABLE messages (
          id SERIAL PRIMARY KEY,
          room_id INT REFERENCES chat_rooms(id) ON DELETE CASCADE,
          sender_id INT REFERENCES users(id),
          message_text TEXT NOT NULL,
          attachment_url VARCHAR(500),
          sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- SEED DATA ---
    console.log('Seeding courses...');
    const seedCourses = [
      ['MATHS', 'Maths'],
      ['BIOLOGY', 'Biology'],
      ['PHYSICS', 'Physics'],
      ['CHEMISTRY', 'Chemistry'],
      ['ZOOLOGY', 'Zoology'],
      ['GEOGRAPHY', 'Geography'],
      ['HISTORY', 'History'],
    ];

    const courseMap = {};
    for (const [code, name] of seedCourses) {
      const res = await client.query(
        'INSERT INTO courses (course_code, course_name) VALUES ($1, $2) RETURNING id;',
        [code, name]
      );
      courseMap[code] = res.rows[0].id;
    }

    console.log('Seeding users...');
    // Seeding done (no default students, teachers, or admins seeded. Database is a clean slate for real users)

    // Seeding done (no teachers/admins seeded)

    await client.query('COMMIT');
    console.log('Database schema created and seeded successfully with roles and drawer tables!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error setting up database schema:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
