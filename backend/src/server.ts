import app from './app';
import { env } from './config/env';
import { pool } from './config/database';
import { readFileSync } from 'fs';
import { resolve } from 'path';

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    // Check if tables already exist (e.g., users table)
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'users'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('Database tables not found. Initializing schema...');
      
      const schemaPath = resolve(__dirname, '../sql/001_schema.sql');
      const seedPath = resolve(__dirname, '../sql/002_seed.sql');
      
      const schema = readFileSync(schemaPath, 'utf-8');
      const seed = readFileSync(seedPath, 'utf-8');

      await client.query(schema);
      console.log('Schema applied successfully.');
      
      await client.query(seed);
      console.log('Seed data applied successfully.');
    } else {
      console.log('Database already initialized.');
    }
  } catch (err) {
    console.error('Error during database initialization:', err);
    throw err;
  } finally {
    client.release();
  }
}

async function start() {
  try {
    console.log('Connecting to database...');
    await initializeDatabase();
    console.log('Database connected and initialized successfully');
  } catch (err) {
    console.error('Database connection failed:', err);
    console.warn('Server starting without database — some endpoints will fail');
  }

  app.listen(env.port, () => {
    console.log(`EMR API server running on port ${env.port} [${env.nodeEnv}]`);
    console.log(`Health check: http://localhost:${env.port}/api/v1/health`);
  });
}

start();
