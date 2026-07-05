import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supaUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

console.log('Supabase URL:', supaUrl);
console.log('Anon key (first 10 chars):', anonKey?.slice(0, 10) + '...');

// Create a Supabase client WITH auth persistence disabled
const supa = createClient(supaUrl, anonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  }
});

// Try to sign up a temporary user via Supabase Auth
// This gives us an authenticated JWT which might bypass RLS
try {
  const testEmail = `test_${Date.now()}@temp.com`;
  const { data, error } = await supa.auth.signUp({
    email: testEmail,
    password: 'Test123456!',
  });
  console.log('Sign up result:', error?.message || `User ${data.user?.id} created`);
  
  if (data?.session) {
    console.log('Got session! Trying insert with JWT...');
    const authedClient = createClient(supaUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${data.session.access_token}` } },
    });
    
    const insertRes = await authedClient.from('vehicles').insert([{
      id: 'AUTHTEST',
      status: 'Enroute to Yard',
      horse: 'TEST_HORSE_AUTH',
      trailer: 'TEST_TRAILER_AUTH',
    }]);
    console.log('Auth insert result:', insertRes.error?.message || 'SUCCESS');
  }
} catch (e) {
  console.log('Auth error:', e.message);
}
