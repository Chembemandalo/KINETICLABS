import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const sql = `
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  department text NOT NULL,
  system_role text NOT NULL,
  status text DEFAULT 'ACTIVE',
  contact_phone text,
  contact_email text,
  nrc text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
`;

async function run() {
  const rpcs = ['exec_sql', 'run_sql', 'execute_sql', 'sql', 'exec', 'query'];
  for (const rpcName of rpcs) {
    console.log(`Trying RPC: ${rpcName}...`);
    try {
      const { data, error } = await supabase.rpc(rpcName, { sql_query: sql, sql: sql, query: sql });
      if (error) {
        console.log(`RPC ${rpcName} returned error:`, error.message);
      } else {
        console.log(`RPC ${rpcName} succeeded! Data:`, data);
        return;
      }
    } catch (e: any) {
      console.log(`RPC ${rpcName} failed:`, e.message);
    }
  }
}

run();
