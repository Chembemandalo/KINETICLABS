import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Try to create a simple function
const r = await supa.rpc('import_vehicle', {
  p_id: 'FIXTEST',
  p_last_maintenance: null,
  p_horse: 'X',
  p_trailer: 'Y',
  p_status: 'Enroute to Yard',
  p_expected_date: '2024-01-01',
});
console.log('import_vehicle:', r.error?.message || r.data);

// Try bulk with explicit nulls
const vehicles = [{
  id: 'FIXTEST2',
  status: 'Enroute to Yard',
  horse: 'X',
  trailer: 'Y',
}];
const r2 = await supa.rpc('import_vehicles_bulk', { p_vehicles: vehicles });
console.log('import_vehicles_bulk:', r2.error?.message || JSON.stringify(r2.data));

// Actually let me check if maybe the column type is DIFFERENT
// by reading what tables actually exist
const r3 = await supa.from('vehicles').select('*').limit(1).maybeSingle();
console.log('vehicle sample:', r3.error?.message || JSON.stringify(r3.data));

// List all tables in public schema by trying them
const tables = ['nominations', 'notifications', 'tracking_logs', 'hourly_tracking'];
for (const t of tables) {
  const tr = await supa.from(t).select('*').limit(1);
  console.log(`${t}: ${tr.error?.message || (tr.data?.length || 0) + ' rows'}`);
}
