import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });
const supaUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

// Try direct insert via REST API bypassing RPC
// The "Prefer: resolution=merge-duplicates" might work differently
const vehicle = {
  id: 'TEST001',
  status: 'Enroute to Yard',
  driver: '',
  horse: 'TEST_HORSE',
  trailer: 'TEST_TRAILER',
  trips_made: 0,
  offloads_materials: 0,
  fuel: 100,
  speed: 0,
  mileage: 0,
};

const resp = await fetch(`${supaUrl}/rest/v1/vehicles`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': anonKey,
    'Authorization': `Bearer ${anonKey}`,
    'Prefer': 'return=minimal',
  },
  body: JSON.stringify(vehicle),
});
console.log('Status:', resp.status);
const text = await resp.text();
console.log('Response:', text);

// Check if it was inserted
const check = await fetch(`${supaUrl}/rest/v1/vehicles?id=eq.TEST001&select=id`, {
  headers: { 'apikey': anonKey, 'Authorization': `Bearer ${anonKey}` },
});
const checkData = await check.json();
console.log('Check result:', checkData);
