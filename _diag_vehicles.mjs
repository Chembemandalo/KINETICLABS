import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Check vehicles table
const v = await supa.from('vehicles').select('*');
console.log('=== VEHICLES ===');
console.log('Status:', v.status, v.statusText);
console.log('Count:', v.data?.length);
if (v.error) console.log('Error:', v.error);
if (v.data && v.data.length > 0) {
  console.log('First 3:', JSON.stringify(v.data.slice(0, 3), null, 2));
  console.log('Columns:', Object.keys(v.data[0]));
} else {
  // Try just getting one row with count
  const c = await supa.from('vehicles').select('id', { count: 'exact', head: true });
  console.log('Count only:', c);
}
