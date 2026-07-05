import { readFileSync } from 'fs';
import * as XLSX from 'xlsx';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: './.env.local' });

const supa = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

const buf = readFileSync("C:\\Users\\SGL-FLEET-OFFICER-1\\Documents\\HORSE.xlsx");
const wb = XLSX.read(buf, { type: 'buffer' });
const sheet = wb.Sheets[wb.SheetNames[0]];
const raw = XLSX.utils.sheet_to_json(sheet, { header: 1 });

const headerRowIdx = 2;
const headers = raw[headerRowIdx].map(h => String(h ?? '').trim().toUpperCase());

const dbColMap = {
  'VERHICLE ID': 'id', 'VEHICLE ID': 'id', 'ID': 'id', 'VEHICLE': 'id',
  'TRUCK ID': 'id', 'TRUCK NO': 'id', 'TRUCK NO.': 'id', 'TRUCK': 'id',
  'HORSE NO.': 'horse', 'HORSE NO': 'horse', 'HORSE LICENSE': 'horse', 'HORSE': 'horse',
  'TRAILER NO.': 'trailer', 'TRAILER NO': 'trailer', 'TRAILER LICENSE': 'trailer', 'TRAILER': 'trailer',
};

const colIdx = [];
for (let c = 0; c < headers.length; c++) {
  const h = headers[c];
  const dbCol = dbColMap[h];
  if (dbCol) colIdx.push({ idx: c, dbCol });
}

const dataRows = raw.slice(headerRowIdx + 1).filter(row => row.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== ''));

const results = [];
for (const row of dataRows) {
  const mapped = {};
  for (const { idx, dbCol } of colIdx) {
    const val = row[idx];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      mapped[dbCol] = String(val).trim();
    }
  }
  if (!mapped.id) continue;
  mapped.id = mapped.id.toUpperCase();

  // Use single import with null for date fields
  const { data, error } = await supa.rpc('import_vehicle', {
    p_id: mapped.id,
    p_status: 'Enroute to Yard',
    p_driver: '',
    p_driver_nrc: '',
    p_driver_phone: '',
    p_horse: mapped.horse || '',
    p_trailer: mapped.trailer || '',
    p_last_maintenance: null,
    p_expected_date: null,
    p_comment: '',
    p_location: '',
    p_offload_location: '',
    p_fuel: 100,
    p_speed: 0,
    p_mileage: 0
  });

  if (error) {
    results.push({ id: mapped.id, status: 'error: ' + error.message });
  } else {
    results.push({ id: mapped.id, status: 'imported' });
  }
}

const ok = results.filter(r => r.status === 'imported').length;
const fail = results.filter(r => r.status !== 'imported').length;
console.log(`\nDone: ${ok} imported, ${fail} failed`);
results.filter(r => r.status !== 'imported').forEach(r => console.log(`  ${r.id}: ${r.status}`));
