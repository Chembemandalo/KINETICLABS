import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: './.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  const { data, error } = await supabase.from('vehicles').select('id, status');
  if (error) {
    console.error(error);
  } else {
    console.log("Vehicles status count:");
    const counts: Record<string, number> = {};
    data.forEach((v: any) => {
      counts[v.status] = (counts[v.status] || 0) + 1;
    });
    console.log(counts);
  }
}

run();
