import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Check actual columns of vehicles table by describing it
const { data, error } = await supa.rpc('import_vehicle', {
  p_id: 'TEST001',
  p_status: 'Enroute to Yard',
  p_horse: 'TEST HORSE',
  p_trailer: 'TEST TRAILER',
});
console.log("Single import result:", error?.message || data);

// Check if it exists
const { data: rows } = await supa.from('vehicles').select('id').eq('id', 'TEST001');
console.log("Check TEST001:", rows);
