import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supaUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Try to sign in via Supabase Auth with an existing user
// First, check if the profiles table has users with plaintext passwords somewhere
// The SQL migration sets password_hash = encode(digest('kinetic123', 'sha256'), 'hex')
// But Supabase Auth uses a different password system - so this won't work for gotrue

// Let me try a different approach: use the REST API with the 'Prefer' header
// to try a different content type or params format

// Actually, let me try to use pg-meta API (Supabase's internal management API)
// The project's internal API is at: https://dmhcpzyyzcztocglqksu.supabase.co/auth/v1/
const mgmtUrl = supaUrl.replace('.supabase.co', '.supabase.co/rest/v1/');

// Try to query the RPC function directly using REST with different content types
// The key insight: maybe the RPC accepts the params differently via raw POST

// Try calling with the params as a raw JSON array (positional args)
const resp = await fetch(`${supaUrl}/rest/v1/rpc/import_vehicle`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': anonKey,
    'Authorization': `Bearer ${anonKey}`,
  },
  body: JSON.stringify({
    p_id: 'TESTARR',
    p_horse: 'HORSE',
    p_trailer: 'TRAILER',
    p_last_maintenance: null,
    p_expected_date: null,
  }),
});
const result = await resp.json();
console.log('Raw REST result:', JSON.stringify(result));

// Try with ALL params explicitly as null/empty
const resp2 = await fetch(`${supaUrl}/rest/v1/rpc/import_vehicle`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': anonKey,
    'Authorization': `Bearer ${anonKey}`,
  },
  body: JSON.stringify({
    p_id: 'TESTARR2',
    p_status: 'Enroute to Yard',
    p_driver: '',
    p_driver_nrc: '',
    p_driver_phone: '',
    p_horse: 'HORSE2',
    p_trailer: 'TRAILER2',
    p_last_maintenance: null,
    p_expected_date: null,
    p_comment: '',
    p_location: '',
    p_offload_location: '',
    p_fuel: 100,
    p_speed: 0,
    p_mileage: 0,
  }),
});
const result2 = await resp2.json();
console.log('Full params result:', JSON.stringify(result2));
