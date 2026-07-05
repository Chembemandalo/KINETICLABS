import { readFileSync } from 'fs';
import * as XLSX from 'xlsx';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

// Check if import RPC exists
const rpcCheck = await supa.rpc('import_vehicles_bulk', { p_vehicles: [] });
console.log("RPC check:", rpcCheck.status, rpcCheck.statusText, rpcCheck.error?.message || 'OK');

// Check if RLS is enabled on vehicles
const rlsCheck = await supa.from('vehicles').select('id').limit(1);
console.log("Query check:", rlsCheck.status, rlsCheck.statusText, rlsCheck.error?.message || 'OK');
