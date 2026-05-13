import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Pool } from 'pg';

async function initDb() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log('Connecting to database...');
    const client = await pool.connect();

    console.log('Running schema...');
    const schema = readFileSync(resolve(__dirname, '../sql/001_schema.sql'), 'utf-8');
    await client.query(schema);
    console.log('Schema applied.');

    console.log('Running seed data...');
    const seed = readFileSync(resolve(__dirname, '../sql/002_seed.sql'), 'utf-8');
    await client.query(seed);
    console.log('Seed data applied.');

    client.release();
    console.log('Database initialized successfully!');
  } catch (err) {
    console.error('Database init failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDb();
