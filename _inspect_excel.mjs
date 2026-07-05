import { readFileSync } from 'fs';
import * as XLSX from 'xlsx';

const buf = readFileSync("C:\\Users\\SGL-FLEET-OFFICER-1\\Documents\\HORSE.xlsx");
const wb = XLSX.read(buf, { type: 'buffer' });
const sheet = wb.Sheets[wb.SheetNames[0]];
const raw = XLSX.utils.sheet_to_json(sheet, { header: 1 });

console.log("Sheet name:", wb.SheetNames[0]);
console.log("Total rows:", raw.length);

// Find header row
let headerRowIdx = -1;
for (let r = 0; r < raw.length; r++) {
  const row = raw[r];
  if (!row || row.length === 0) continue;
  const rowStr = row.map(c => String(c ?? '').trim().toUpperCase()).join(' | ');
  console.log(`Row ${r}: ${rowStr.slice(0, 200)}`);
  const hasVehicleId = row.some(cell => {
    const s = String(cell ?? '').trim().toUpperCase();
    return ['VEHICLE ID', 'VERHICLE ID', 'ID', 'VEHICLE', 'TRUCK ID', 'TRUCK NO', 'TRUCK NO.', 'TRUCK'].includes(s);
  });
  if (hasVehicleId && headerRowIdx === -1) {
    headerRowIdx = r;
    console.log(`  ^^^ HEADER ROW`);
  }
}

console.log(`\nHeader row index: ${headerRowIdx}`);
if (headerRowIdx >= 0) {
  const headers = raw[headerRowIdx].map(h => String(h ?? '').trim());
  console.log("Headers:", headers);
  const dataRows = raw.slice(headerRowIdx + 1).filter(row => row.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== ''));
  console.log("Data rows:", dataRows.length);
  if (dataRows.length > 0) {
    console.log("First row:", dataRows[0]);
  }
}
