import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Try with valid date string instead of null
const r = await supa.rpc('import_vehicle', {
  p_id: 'TEST999',
  p_status: 'Enroute to Yard',
  p_driver: '',
  p_driver_nrc: '',
  p_driver_phone: '',
  p_horse: 'TEST99',
  p_trailer: 'TEST99',
  p_last_maintenance: '2024-01-15',
  p_expected_date: '2024-06-15',
  p_comment: '',
  p_location: '',
  p_offload_location: '',
  p_fuel: 100,
  p_speed: 0,
  p_mileage: 0,
});
console.log('Result:', r.error?.message || r.data);

// Check if it worked
const check = await supa.from('vehicles').select('id, horse, trailer').eq('id', 'TEST999');
console.log('Check:', JSON.stringify(check.data));

// Clean up
await supa.from('vehicles').delete().eq('id', 'TEST999');
console.log('Cleaned up');
