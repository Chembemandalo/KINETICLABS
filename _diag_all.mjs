import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Check what tables exist and their data
const tables = ['vehicles', 'profiles', 'drivers', 'tracking_logs', 'hourly_tracking', 'workshop_logs', 'nominations', 'trips', 'fuel_logs', 'reports', 'notifications'];
for (const t of tables) {
  const r = await supa.from(t).select('*').limit(3);
  console.log(`${t}: ${r.data?.length || 0} rows, error: ${r.error?.message || 'none'}`);
  if (r.data?.length) console.log('  sample:', JSON.stringify(r.data[0]));
}
