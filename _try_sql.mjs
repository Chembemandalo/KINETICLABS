import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supaUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Try various raw SQL endpoints that Supabase might have
const endpoints = [
  `${supaUrl}/rest/v1/?/sql`,
  `${supaUrl}/rest/v1/rpc/`,
  `${supaUrl}/sql`,
  `${supaUrl}/rest/v1/`,  
];

const sql = "SELECT 1 as test";

for (const endpoint of endpoints) {
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
        'Accept': 'application/json',
      },
      body: JSON.stringify({ query: sql }),
    });
    console.log(`${endpoint}: ${resp.status} ${resp.statusText}`);
    const text = await resp.text();
    console.log(`  Response: ${text.slice(0, 200)}`);
  } catch (e) {
    console.log(`${endpoint}: ERROR ${e.message}`);
  }
}

// Also try GET with SQL as query parameter
try {
  const resp = await fetch(`${supaUrl}/rest/v1/?/sql?query=SELECT+1+as+test`, {
    headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}` },
  });
  console.log(`GET /rest/v1/?/sql: ${resp.status}`);
} catch (e) {
  console.log(`GET failed: ${e.message}`);
}
