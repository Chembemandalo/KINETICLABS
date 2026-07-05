import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Use the project-specific hostname directly
// pg will automatically set servername = host for non-IP hosts
const pool = new pg.Pool({
  host: `${projectRef}.pooler.supabase.com`,
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  connectionTimeoutMillis: 15000,
  ssl: {
    rejectUnauthorized: false,
  },
});

try {
  const client = await pool.connect();
  console.log('CONNECTED!');
  const r = await client.query('SELECT current_user');
  console.log('User:', r.rows[0].current_user);
  
  await client.query('ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY');
  console.log('RLS disabled on vehicles');
  
  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text`);
  console.log('last_maintenance fixed');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text`);
  console.log('expected_date fixed');
  
  client.release();
} catch (err) {
  console.log('Error:', err.message, err.code || '');
}
await pool.end();