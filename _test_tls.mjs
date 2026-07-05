import tls from 'tls';

const projectRef = 'dmhcpzyyzcztocglqksu';

// Try to establish a raw TLS connection with SNI servername
const socket = tls.connect({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  servername: `${projectRef}.pooler.supabase.com`,
  rejectUnauthorized: false,
});

socket.on('connect', () => {
  console.log('TLS connected!');
  console.log('Authorized:', socket.authorized);
  console.log('Servername:', socket.servername);
  socket.write('test\n');
});

socket.on('data', (data) => {
  console.log('Data:', data.toString());
  socket.end();
});

socket.on('error', (err) => {
  console.log('Error:', err.message);
});

socket.setTimeout(10000, () => {
  console.log('Timeout');
  socket.destroy();
});
