import { hashPassword } from './src/lib/auth';

async function test() {
  const common = ['password', '123456', 'admin', 'kamanga', 'martin', 'kinetic', 'kinetic123'];
  for (const pwd of common) {
    const hash = await hashPassword(pwd);
    console.log(`Password: "${pwd}", Hash: ${hash}`);
  }
}

test();
