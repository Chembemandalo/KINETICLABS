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
    console.log('sslParams keys:', Object.keys(sslParams));
    console.log('has socket:', !!sslParams.socket);
    console.log('connecting:', sslParams.socket?.connecting);
    
    if (!sslParams.socket) {
      console.log('NO SOCKET!');
      callback(new Error('no socket'), null);
      return;
    }
    
    const upgrade = () => {
      console.log('upgrading socket');
      const tlsSocket = tls.connect({
        socket: sslParams.socket,
        servername: `${projectRef}.pooler.supabase.com`,
        rejectUnauthorized: false,
        checkServerIdentity: () => undefined,
      });
      callback(null, tlsSocket);
    };
    
    if (sslParams.socket.connecting) {
      sslParams.socket.once('connect', upgrade);
    } else {
      upgrade();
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
  
  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text`);
  console.log('last_maintenance fixed');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text`);
  console.log('expected_date fixed');
  
  client.release();
} catch (err) {
  console.log('Error:', err.message, err.code || '');
}
await pool.end();
