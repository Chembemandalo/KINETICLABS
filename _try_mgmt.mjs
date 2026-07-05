import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const projectRef = 'dmhcpzyyzcztocglqksu';

// Try Supabase Management API endpoints
const endpoints = [
  `https://api.supabase.com/v1/projects/${projectRef}`,
  `https://api.supabase.com/v1/projects/${projectRef}/sql/query`,
  `https://${projectRef}.supabase.co/rest/v1/`,
];

for (const url of endpoints) {
  try {
    const resp = await fetch(url, {
      headers: {
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
      },
    });
    const text = await resp.text();
    console.log(`${url}: ${resp.status} ${text.slice(0, 150)}`);
  } catch (e) {
    console.log(`${url}: ERROR ${e.message}`);
  }
}
