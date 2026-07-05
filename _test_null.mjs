import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Try passing explicit null and date strings to see what works
const tests = [
  { label: 'empty string', p_last_maintenance: '' },
  { label: 'null', p_last_maintenance: null },
  { label: 'undefined', p_last_maintenance: undefined },
  { label: 'date string', p_last_maintenance: '2024-01-15' },
];

for (const t of tests) {
  const r = await supa.rpc('import_vehicle', {
    p_id: 'TEST_' + t.label.slice(0, 4).toUpperCase(),
    p_last_maintenance: t.p_last_maintenance,
    p_horse: 'TEST_HORSE',
    p_trailer: 'TEST_TRAILER',
  });
  console.log(`${t.label}: ${r.error?.message || 'OK -> ' + r.data}`);
}

// Clean up test rows
await supa.from('vehicles').delete().like('id', 'TEST_%');
console.log('Cleaned up test rows');
