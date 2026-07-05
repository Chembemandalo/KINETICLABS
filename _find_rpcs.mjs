import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Try calling various SQL execution RPCs
const rpcs = [
  { name: 'exec_sql', args: { sql_text: 'SELECT 1' } },
  { name: 'exec_sql', args: { sql_query: 'SELECT 1' } },
  { name: 'exec_sql', args: { query: 'SELECT 1' } },
  { name: 'run_sql', args: { sql: 'SELECT 1' } },
  { name: 'execute_sql', args: { sql_text: 'SELECT 1' } },
  { name: 'sql', args: { query: 'SELECT 1' } },
];

for (const rpc of rpcs) {
  const r = await supa.rpc(rpc.name, rpc.args);
  console.log(`${rpc.name}: ${r.error?.message || 'OK -> ' + JSON.stringify(r.data)}`);
}

// Check pg_available_extensions for hints
const r = await supa.from('vehicles').select('id, last_maintenance');
console.log('\nvehicles query:', r.error?.message || JSON.stringify(r.data));
