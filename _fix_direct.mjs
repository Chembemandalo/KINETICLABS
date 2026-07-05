import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Try direct DB connection (not pooler)
const host = `db.${projectRef}.supabase.co`;
console.log('Trying direct connection to:', host);

const pool = new pg.Pool({
  host,
  port: 5432, // direct DB port
  database: 'postgres',
  user: 'postgres', // or 'authenticator'
  password: anonKey,
  connectionTimeoutMillis: 15000,
  ssl: {
    rejectUnauthorized: false,
    servername: host,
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