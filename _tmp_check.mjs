import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
// Check if password_hash column exists by trying to select it
const r1 = await supa.from('profiles').select('id, full_name, contact_email, system_role').limit(1);
console.log('Basic select:', r1.status, r1.statusText, 'data:', r1.data?.length);
// Check vehicles table
const r2 = await supa.from('vehicles').select('*').limit(1);
console.log('Vehicles select:', r2.status, r2.statusText, 'data:', r2.data?.length);
// Check what tables exist
const r3 = await supa.rpc('exec_sql', { sql_query: "SELECT table_name FROM information_schema.tables WHERE table_schema='public'" });
console.log('Tables via RPC:', JSON.stringify(r3));
