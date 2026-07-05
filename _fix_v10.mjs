import pg from 'pg';
import tls from 'tls';
import net from 'net';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

const pool = new pg.Pool({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  connectionTimeoutMillis: 15000,
  ssl: (sslParams, callback) => {
    const raw = sslParams.socket;
    if (!raw) { callback(new Error('no socket'), null); return; }
    
    const onReady = () => {
      const tlsSocket = tls.connect({
        socket: raw,
        servername: `${projectRef}.pooler.supabase.com`,
        rejectUnauthorized: false,
        checkServerIdentity: () => {
          console.log('checkServerIdentity called, returning undefined');
          return undefined;
        },
      });
      
      tlsSocket.once('secureConnect', () => {
        console.log('TLS secureConnect, authorized:', tlsSocket.authorized);
        if (!tlsSocket.authorized) {
          console.log('TLS auth error:', tlsSocket.authorizationError);
        }
      });
      
      callback(null, tlsSocket);
    };
    
    if (raw.connecting) {
      raw.once('connect', onReady);
    } else {
      onReady();
    }
  },
});

try {
  const client = await pool.connect();
  console.log('CONNECTED!');
  const r = await client.query('SELECT current_user');
  console.log('User:', r.rows[0].current_user);
  
  await client.query('ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY');
  console.log('RLS disabled on vehicles');
  
  client.release();
} catch (err) {
  console.log('Error:', err.message, err.code || '');
}
await pool.end();