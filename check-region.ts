import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;

async function run() {
  try {
    const response = await fetch(supabaseUrl!);
    console.log("Status:", response.status);
    console.log("Headers:");
    for (const [key, value] of response.headers.entries()) {
      console.log(`${key}: ${value}`);
    }
  } catch (error: any) {
    console.error("Error:", error.message);
  }
}

run();
