import sqlite3 from 'sqlite3';
import path from 'path';

const dbPath = path.resolve('student_grp.db');
console.log(`Connecting to database at: ${dbPath}`);

const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
});

// Run queries to inspect tables
db.serialize(() => {
  console.log('\n--- DATABASE TABLES ---');
  db.all("SELECT name FROM sqlite_master WHERE type='table';", [], (err, tables) => {
    if (err) {
      console.error('Error querying tables:', err.message);
      return;
    }
    console.log(tables.map(t => t.name).join(', '));
  });

  console.log('\n--- REGISTERED USERS ---');
  db.all("SELECT id, name, email, role, age, class, board, state FROM users;", [], (err, users) => {
    if (err) {
      console.error('Error querying users:', err.message);
      return;
    }
    if (users.length === 0) {
      console.log('No users registered in the database yet.');
    } else {
      console.table(users);
    }
  });

  console.log('\n--- CHAT ROOMS & MESSAGE COUNT ---');
  db.all(`
    SELECT r.id as room_id, c.course_name, COUNT(m.id) as message_count 
    FROM chat_rooms r
    LEFT JOIN courses c ON r.course_id = c.id
    LEFT JOIN messages m ON r.id = m.room_id
    GROUP BY r.id;
  `, [], (err, rooms) => {
    if (err) {
      console.error('Error querying chat rooms:', err.message);
      return;
    }
    if (rooms.length === 0) {
      console.log('No active study chat rooms found.');
    } else {
      console.table(rooms);
    }
    db.close();
  });
});
