import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Try bulk import with minimal fields
const vehicles = [{
  id: 'TEST001',
  status: 'Enroute to Yard',
  driver: '',
  horse: 'TEST HORSE',
  trailer: 'TEST TRAILER',
}];

const { data, error } = await supa.rpc('import_vehicles_bulk', { p_vehicles: vehicles });
console.log('Bulk result:', error?.message || JSON.stringify(data));
