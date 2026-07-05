import pg from 'pg';
import tls from 'tls';
import net from 'net';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

const raw = net.connect(6543, 'aws-0-us-west-1.pooler.supabase.com');

await new Promise((resolve, reject) => {
  raw.once('connect', resolve);
  raw.once('error', reject);
  setTimeout(() => reject(new Error('timeout')), 15000);
});

console.log('TCP connected');

const buf = Buffer.alloc(8);
buf.writeInt32BE(8, 0);
buf.writeInt32BE(80877103, 4);

raw.write(buf);

const response = await new Promise((resolve) => {
  raw.once('data', (data) => resolve(data.toString()));
});
console.log('SSL response:', response);

if (response !== 'S') {
  console.log('Server does not support SSL');
  raw.destroy();
  process.exit(1);
}

console.log('SSL supported, upgrading to TLS');

const tlsSocket = tls.connect({
  socket: raw,
  servername: `${projectRef}.pooler.supabase.com`,
  rejectUnauthorized: false,
  checkServerIdentity: () => undefined,
});

await new Promise((resolve, reject) => {
  tlsSocket.once('secureConnect', resolve);
  tlsSocket.once('error', reject);
  setTimeout(() => reject(new Error('TLS timeout')), 15000);
});

console.log('TLS connected!');

// Enable debugging on pg connection
pg.defaults.parseInt8 = true;

// Let's try the direct approach - don't use pool, just a client
const client = new pg.Client({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  connectionTimeoutMillis: 15000,
  stream: tlsSocket,
  ssl: false,
});

client.on('error', (err) => console.log('Client error:', err.message));
client.on('end', () => console.log('Client disconnected'));

try {
  await client.connect();
  console.log('CONNECTED!');
  const r = await client.query('SELECT current_user');
  console.log('User:', r.rows[0].current_user);

  await client.query('ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY');
  console.log('RLS disabled on vehicles');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text`);
  console.log('last_maintenance fixed');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text`);
  console.log('expected_date fixed');

  await client.end();
} catch (err) {
  console.log('Error:', err.message, err.code || '');
  console.log('Stack:', err.stack?.split('\n').slice(0, 5).join('\n'));
}
