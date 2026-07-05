import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supaUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Try raw fetch to see exactly what's sent
const body = { p_id: 'TEST001', p_last_maintenance: null, p_horse: 'X', p_trailer: 'Y' };
console.log('Sending body:', JSON.stringify(body));

const resp = await fetch(`${supaUrl}/rest/v1/rpc/import_vehicle`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': anonKey,
    'Authorization': `Bearer ${anonKey}`,
  },
  body: JSON.stringify(body),
});
const text = await resp.text();
console.log('Response status:', resp.status);
console.log('Response:', text);

// Now try with the default supabase client
const supa = createClient(supaUrl, anonKey);
const r = await supa.rpc('import_vehicle', { p_id: 'TEST002', p_last_maintenance: null, p_horse: 'X', p_trailer: 'Y' });
console.log('\nSupabase client result:', r.error?.message || r.data);
