import pg from 'pg';
import sqlite3 from 'sqlite3';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

let pgPool = null;
let sqliteDb = null;
let useSQLite = false;
let dbInitialized = false;

// Helper to determine if we should use SQLite
const initializeDbConnection = async () => {
  if (dbInitialized) return;

  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('postgres')) {
    console.log('DATABASE_URL is not PostgreSQL. Falling back to SQLite...');
    setupSQLite();
    dbInitialized = true;
    return;
  }

  try {
    const { Pool } = pg;
    const poolConfig = process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1500 }
      : {
          user: process.env.PGUSER || 'postgres',
          host: process.env.PGHOST || 'localhost',
          database: process.env.PGDATABASE || 'student_grp',
          password: process.env.PGPASSWORD || 'postgres',
          port: parseInt(process.env.PGPORT || '5432'),
          connectionTimeoutMillis: 1500
        };

    pgPool = new Pool(poolConfig);
    const client = await pgPool.connect();
    client.release();
    console.log('Connected to PostgreSQL successfully.');
  } catch (err) {
    console.warn('PostgreSQL connection failed. Falling back to local SQLite. Error:', err.message);
    setupSQLite();
  }
  
  // Run startup migrations to ensure password recovery columns exist
  try {
    await query("ALTER TABLE users ADD COLUMN reset_token VARCHAR(255);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN reset_token_expiry TIMESTAMP;");
  } catch (e) {}
  try {
    await query("ALTER TABLE messages ADD COLUMN attachment_url VARCHAR(500);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN age INT;");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN class VARCHAR(50);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN syllabus VARCHAR(100);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN board VARCHAR(50);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN father_name VARCHAR(100);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN mother_name VARCHAR(100);");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN address TEXT;");
  } catch (e) {}
  try {
    await query("ALTER TABLE users ADD COLUMN state VARCHAR(100);");
  } catch (e) {}

  // Create connection_requests table
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS connection_requests (
          id SERIAL PRIMARY KEY,
          sender_id INT REFERENCES users(id) ON DELETE CASCADE,
          receiver_id INT REFERENCES users(id) ON DELETE CASCADE,
          status VARCHAR(20) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(sender_id, receiver_id)
      );
    `);
  } catch (e) {
    console.error("Migration error creating connection_requests table:", e.message);
  }

  // Create study_tasks table
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS study_tasks (
          id SERIAL PRIMARY KEY,
          user_id INT REFERENCES users(id) ON DELETE CASCADE,
          task_text VARCHAR(255) NOT NULL,
          is_completed BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
  } catch (e) {
    console.error("Migration error creating study_tasks table:", e.message);
  }

  dbInitialized = true;
};

const setupSQLite = () => {
  useSQLite = true;
  const dbPath = path.resolve('student_grp.db');
  console.log(`Initializing SQLite database at: ${dbPath}`);
  sqliteDb = new sqlite3.Database(dbPath);
  
  // Enable foreign key constraints in SQLite
  sqliteDb.run('PRAGMA foreign_keys = ON;', (err) => {
    if (err) console.error('Failed to enable SQLite foreign keys:', err);
  });
};

export const query = (text, params = []) => {
  if (!useSQLite) {
    return pgPool.query(text, params);
  }

  return new Promise((resolve, reject) => {
    let sqliteSQL = text;
    
    // Translate Postgres SERIAL PRIMARY KEY to SQLite INTEGER PRIMARY KEY AUTOINCREMENT
    sqliteSQL = sqliteSQL.replace(/SERIAL PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
    
    // Strip CASCADE from DROP TABLE statements (SQLite doesn't support cascades on drop)
    sqliteSQL = sqliteSQL.replace(/\s+CASCADE\s*;/gi, ';');
    
    // Translate Postgres ARRAY_AGG(json_build_object(...)) to SQLite json_group_array(json_object(...))
    sqliteSQL = sqliteSQL.replace(/ARRAY_AGG\s*\(\s*json_build_object/gi, 'json_group_array(json_object');
    
    // Translate Postgres string_agg(..., ' & ') to SQLite group_concat(..., ' & ')
    sqliteSQL = sqliteSQL.replace(/string_agg\(([^,]+),\s*'\s*&\s*'\)/gi, "group_concat($1, ' & ')");
    
    // Translate ORDER BY ... NULLS LAST
    sqliteSQL = sqliteSQL.replace(/ORDER BY last_message_time DESC NULLS LAST/gi, 
      'ORDER BY CASE WHEN last_message_time IS NULL THEN 1 ELSE 0 END, last_message_time DESC');

    // Convert PG positional placeholders ($1, $2) to SQLite (?1, ?2)
    sqliteSQL = sqliteSQL.replace(/\$([0-9]+)/g, '?$1');

    const trimmedSQL = sqliteSQL.trim().toUpperCase();
    const isSelect = trimmedSQL.startsWith('SELECT');

    if (isSelect) {
      sqliteDb.all(sqliteSQL, params, (err, rows) => {
        if (err) {
          console.error('SQLite query error:', err, 'SQL:', sqliteSQL);
          return reject(err);
        }
        resolve({ rows });
      });
    } else {
      // For statements with RETURNING, run() doesn't return result rows, but all() does!
      if (sqliteSQL.toUpperCase().includes('RETURNING')) {
        sqliteDb.all(sqliteSQL, params, (err, rows) => {
          if (err) {
            console.error('SQLite RETURNING error:', err, 'SQL:', sqliteSQL);
            return reject(err);
          }
          resolve({ rows });
        });
      } else {
        sqliteDb.run(sqliteSQL, params, function (err) {
          if (err) {
            console.error('SQLite execute error:', err, 'SQL:', sqliteSQL);
            return reject(err);
          }
          resolve({ rows: [], lastID: this.lastID, changes: this.changes });
        });
      }
    }
  });
};

// Run connection initialization immediately
await initializeDbConnection();

const poolMock = {
  connect: async () => {
    if (!useSQLite) {
      return pgPool.connect();
    }
    return {
      query: (t, p) => query(t, p),
      release: () => {},
    };
  },
  end: async () => {
    if (!useSQLite) {
      return pgPool.end();
    }
    return new Promise((resolve) => {
      sqliteDb.close(() => {
        console.log('SQLite database connection closed.');
        resolve();
      });
    });
  }
};

export default poolMock;
