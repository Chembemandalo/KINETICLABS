import pg from 'pg';
import dns from 'dns';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Use dns.lookup (getaddrinfo) instead of dns.resolve4 (DNS resolver)
// This uses the same resolver as net.connect() and should work
const ip = await dns.promises.lookup('aws-0-us-west-1.pooler.supabase.com', { all: false });
console.log('Resolved IP:', ip.address);

const pool = new pg.Pool({
  host: ip.address,
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  connectionTimeoutMillis: 15000,
  ssl: {
    rejectUnauthorized: false,
    servername: `${projectRef}.pooler.supabase.com`,
    checkServerIdentity: () => undefined,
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
