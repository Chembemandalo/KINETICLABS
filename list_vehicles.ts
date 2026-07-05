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
  const { data, error } = await supabase.from('vehicles').select('*');
  if (error) {
    console.error("Error fetching vehicles:", error);
  } else {
    console.log("Total vehicles count in database:", data?.length);
    console.log("Vehicles:");
    console.log(data?.map(v => ({ id: v.id, driver: v.driver, status: v.status })));
  }
}

run();
