import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Try different pooler configurations
const configs = [
  { host: 'aws-0-us-west-1.pooler.supabase.com', port: 6543, user: 'authenticator' },
  { host: 'aws-0-us-west-1.pooler.supabase.com', port: 5432, user: 'authenticator' },
  { host: 'aws-0-us-west-1.pooler.supabase.com', port: 6543, user: 'postgres' },
  { host: 'us-west-1.aws.pooler.supabase.com', port: 6543, user: 'authenticator' },
  { host: 'us-west-1.aws.pooler.supabase.com', port: 5432, user: 'authenticator' },
];

for (const cfg of configs) {
  console.log(`\nTrying ${cfg.host}:${cfg.port} as ${cfg.user}...`);
  const pool = new pg.Pool({
    ...cfg,
    database: 'postgres',
    password: anonKey,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  try {
    const client = await pool.connect();
    console.log('CONNECTED!');
    const r = await client.query('SELECT current_user');
    console.log('User:', r.rows[0].current_user);
    client.release();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.log('Failed:', err.message);
    await pool.end();
  }
}
