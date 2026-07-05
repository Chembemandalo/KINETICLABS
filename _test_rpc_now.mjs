import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

const supabase = createClient(supabaseUrl, anonKey);

// Try calling migrate_schema_v2 - this is SECURITY DEFINER
const { data, error } = await supabase
  .rpc('migrate_schema_v2');

console.log('migrate_schema_v2 result:', JSON.stringify({ data, error: error?.message || error }, null, 2));
