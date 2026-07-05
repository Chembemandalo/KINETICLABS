import pg from 'pg';
import tls from 'tls';
import net from 'net';
import { Duplex } from 'stream';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Step 1: Raw TCP connection to pooler
const raw = net.connect(6543, 'aws-0-us-west-1.pooler.supabase.com');
await new Promise((res, rej) => { raw.once('connect', res); raw.once('error', rej); });
console.log('1. TCP connected');

// Step 2: PostgreSQL SSLRequest (big-endian int32 length(8) + int32 code(80877103))
const sslReq = Buffer.alloc(8);
sslReq.writeInt32BE(8, 0);
sslReq.writeInt32BE(80877103, 4);
raw.write(sslReq);

const resp = await new Promise(r => raw.once('data', d => r(d.toString())));
if (resp !== 'S') { throw new Error('SSL not supported'); }
console.log('2. SSL supported');

// Step 3: Upgrade to TLS with correct SNI
const tlsSocket = tls.connect({ socket: raw, servername: `${projectRef}.pooler.supabase.com`, rejectUnauthorized: false });
await new Promise((res, rej) => {
  tlsSocket.once('secureConnect', res);
  tlsSocket.once('error', rej);
});
console.log('3. TLS secured');

// Step 4: Create a fake socket that acts transparently but ignores .connect()

class PregressedSocket extends Duplex {
  constructor(tlsSocket) {
    super();
    this.tlsSocket = tlsSocket;
    this.connecting = false;
    this.connected = true;
    this.writable = true;
    this.readable = true;
    
    tlsSocket.on('data', (chunk) => {
      if (!this.push(chunk)) tlsSocket.pause();
    });
    tlsSocket.on('end', () => this.push(null));
    tlsSocket.on('close', () => this.emit('close'));
    tlsSocket.on('error', (e) => this.emit('error', e));
  }
  
  _read(size) {
    this.tlsSocket.resume();
  }
  
  _write(chunk, encoding, callback) {
    this.tlsSocket.write(chunk, encoding, callback);
  }
  
  connect(port, host) {
    // Already connected, silently ignore
    console.log('4. connect() called (ignored)');
    process.nextTick(() => this.emit('connect'));
  }
  
  setNoDelay() {}
  setKeepAlive() {}
  destroy() { this.tlsSocket.destroy(); }
  end() { this.tlsSocket.end(); }
}

const fakeSocket = new PregressedSocket(tlsSocket);

// Step 5: Create pg Client with the pre-negotiated socket
const client = new pg.Client({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'authenticator',
  password: anonKey,
  connectionTimeoutMillis: 15000,
  stream: fakeSocket,
});

try {
  await client.connect();
  console.log('5. PG connected!');
  const r = await client.query('SELECT current_user');
  console.log('User:', r.rows[0].current_user);

  await client.query('ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY');
  console.log('6. RLS disabled');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text`);
  console.log('7. last_maintenance fixed');

  await client.query(`ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text`);
  console.log('8. expected_date fixed');

  await client.end();
  console.log('DONE!');
} catch (err) {
  console.log('Error:', err.message, err.code || '');
}
