import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// The Supabase pooler uses SNI-based routing.
// You must pass the project ref as ssl.servername or sni_hostname.
const pool = new pg.Pool({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  ssl: {
    rejectUnauthorized: false,
    servername: `${projectRef}.pooler.supabase.com`,
  },
  connectionTimeoutMillis: 15000,
});

try {
  const client = await pool.connect();
  console.log('CONNECTED!');
  const r = await client.query('SELECT current_user, version()');
  console.log('User:', r.rows[0].current_user);
  
  // Disable RLS
  await client.query('ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY');
  console.log('RLS disabled on vehicles');
  
  // Fix column types
  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text`);
  console.log('last_maintenance fixed');
  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text`);
  console.log('expected_date fixed');
  
  // Also enable anon access
  await client.query('GRANT ALL ON ALL TABLES IN SCHEMA public TO anon');
  console.log('Permissions granted');
  
  client.release();
} catch (err) {
  console.log('Error:', err.message);
}
await pool.end();
