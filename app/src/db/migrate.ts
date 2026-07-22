import * as dotenv from 'dotenv';
dotenv.config();

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pkg from 'pg';
const { Pool } = pkg;

// Validate required database admin environment variables
const requiredEnvVars = ['SQL_HOST', 'SQL_DB_NAME', 'SQL_ADMIN_USER', 'SQL_ADMIN_PASSWORD'];
for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    console.error(`Missing environment variable ${key} in migration script.`);
    process.exit(1);
  }
}

// Create an admin pool connection
const adminPool = new Pool({
  host: process.env.SQL_HOST,
  user: process.env.SQL_ADMIN_USER,
  password: process.env.SQL_ADMIN_PASSWORD,
  database: process.env.SQL_DB_NAME,
  connectionTimeoutMillis: 15000,
});

// Create admin drizzle instance
const adminDb = drizzle(adminPool);

async function runMigrations() {
  console.log('Running Drizzle migrations with admin credentials...');
  try {
    await migrate(adminDb, { migrationsFolder: './drizzle' });
    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await adminPool.end();
  }
}

runMigrations();
