import pg from 'pg';
import net from 'net';
import tls from 'tls';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Patch net.isIP to report the pooler hostname as an IP address
const origIsIP = net.isIP;
const poolerHost = 'aws-0-us-west-1.pooler.supabase.com';

// Patch tls.connect to log options
const origTlsConnect = tls.connect;
tls.connect = (...args) => {
  const options = args[0] || {};
  console.log('tls.connect called with:');
  console.log('  servername:', options.servername);
  console.log('  host:', options.host);
  console.log('  rejectUnauthorized:', options.rejectUnauthorized);
  console.log('  has socket:', !!options.socket);
  return origTlsConnect(...args);
};

net.isIP = (input) => {
  if (input === poolerHost) {
    console.log(`net.isIP("${input}") = 4 (patched)`);
    return 4;
  }
  return origIsIP(input);
};

const pool = new pg.Pool({
  host: poolerHost,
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
  
  client.release();
} catch (err) {
  console.log('Error:', err.message, err.code || '');
} finally {
  net.isIP = origIsIP;
}
await pool.end();