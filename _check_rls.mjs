import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Query existing RLS policies via the REST API's internal schema
const r = await supa.from('pg_policies').select('*').limit(20);
console.log('pg_policies:', r.error?.message || JSON.stringify(r.data, null, 2));
