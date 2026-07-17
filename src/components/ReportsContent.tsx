import { useState, Fragment } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getWeekRange } from '../lib/scoring';
import { Loader2, Printer, Download, Calendar, Fuel, TrendingUp, Save, Clock, ArrowLeft, FileText, Truck } from 'lucide-react';
import { generateReport, getSavedReports, getReportsByDate } from '../lib/reportGenerator';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getAuthUser } from '../lib/auth';
import * as XLSX from 'xlsx';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function ReportsContent() {
  const [activeReport, setActiveReport] = useState<'summary' | 'daily' | 'fuel' | 'weekly' | 'hourly'>('summary');
  const [selectedDate, setSelectedDate] = useState('');
  const [viewingSaved, setViewingSaved] = useState<any | null>(null);

  const { data: summaryData, isLoading: loadingSummary } = useQuery({
    queryKey: ['reportSummary'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('*');
      if (error) throw error;

      const filteredVehicles = data || [];

      const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

      const offloaded = filteredVehicles.filter((v: any) => v.status === 'Offloaded');
      const enrouteLusaka = filteredVehicles.filter((v: any) => v.status === 'Enroute to Yard');
      const enrouteMine = filteredVehicles.filter((v: any) => v.status === 'Enroute to Mine');
      const breakdowns = filteredVehicles.filter((v: any) => v.status === 'Breakdown');
      const workshop = filteredVehicles.filter((v: any) => v.status === 'Workshop');
      const outOfFuel = filteredVehicles.filter((v: any) => v.status === 'Out of Fuel' || Number(v.fuel) <= 5);
      const inYard = filteredVehicles.filter((v: any) =>
        v.status === 'In the Yard' || (
          v.location && 
          v.location.toUpperCase().includes('YARD') && 
          v.status !== 'Offloaded' && 
          v.status !== 'Enroute to Yard' &&
          v.status !== 'Enroute to Mine' &&
          v.status !== 'Workshop' &&
          v.status !== 'Breakdown' &&
          v.status !== 'Out of Fuel'
        )
      );

      return {
        date: dateStr,
        summary: [
          { status: "OFFLOADED TRUCKS", total: offloaded.length },
          { status: "ENROUTE TO LUSAKA", total: enrouteLusaka.length },
          { status: "ENROUTE TO THE MINE", total: enrouteMine.length },
          { status: "IN THE YARD", total: inYard.length },
          { status: "BREAKDOWNS", total: breakdowns.length },
          { status: "WORKSHOP", total: workshop.length },
          { status: "OUT OF FUEL", total: outOfFuel.length },
        ],
        details: {
          offloadings: offloaded.map((v: any) => ({ fleetNo: v.id, status: v.offload_location || "N/A" })),
          enrouteMine: enrouteMine.map((v: any) => ({ fleetNo: v.id, location: v.location || "Transit" })),
          enrouteLusaka: enrouteLusaka.map((v: any) => ({ fleetNo: v.id, location: v.location || "Transit" })),
          breakdowns: breakdowns.map((v: any) => ({ fleetNo: v.id, status: v.comment || "N/A" })),
          workshop: workshop.map((v: any) => ({ fleetNo: v.id, status: v.comment || "N/A" })),
          outOfFuel: outOfFuel.map((v: any) => ({ fleetNo: v.id, status: v.comment || v.location || "N/A" }))
        }
      };
    }
  });

  const { data: dailyData, isLoading: loadingDaily } = useQuery({
    queryKey: ['reportDaily'],
    queryFn: async () => {
      const [vehiclesRes, driversRes] = await Promise.all([
        supabase.from('vehicles').select('*'),
        supabase.from('drivers').select('*')
      ]);
      if (vehiclesRes.error) throw vehiclesRes.error;
      if (driversRes.error) throw driversRes.error;
      const allVehicles = vehiclesRes.data || [];
      const drivers = driversRes.data || [];

      const filteredVehicles = allVehicles;

      const driverByVehicle: Record<string, any> = {};
      drivers.forEach((d: any) => {
        if (d.vehicle_id) driverByVehicle[d.vehicle_id] = d;
      });

      const getDriverName = (vehicleId: string) => {
        const d = driverByVehicle[vehicleId];
        return d ? d.full_name : (filteredVehicles.find((v: any) => v.id === vehicleId)?.driver || 'NO DRIVER');
      };

      const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      
      const enrouteYard = filteredVehicles.filter((v: any) => v.status === 'Enroute to Yard');
      const enrouteMine = filteredVehicles.filter((v: any) => v.status === 'Enroute to Mine');
      const offloaded = filteredVehicles.filter((v: any) => v.status === 'Offloaded');
      const workshop = filteredVehicles.filter((v: any) => v.status === 'Workshop');
      const breakdowns = filteredVehicles.filter((v: any) => v.status === 'Breakdown' || v.status === 'Out of Fuel');
      const inYard = filteredVehicles.filter((v: any) =>
        v.status === 'In the Yard' || (
          v.location && 
          v.location.toUpperCase().includes('YARD') && 
          v.status !== 'Offloaded' && 
          v.status !== 'Enroute to Yard' &&
          v.status !== 'Enroute to Mine' &&
          v.status !== 'Workshop' &&
          v.status !== 'Breakdown' &&
          v.status !== 'Out of Fuel'
        )
      );

      const mapper = (list: any[]) => list.map((v: any, index: number) => ({
        sn: index + 1,
        fleet: v.id.replace(/^H0*/, ''), // Remove H and leading zeros for spreadsheet style
        name: getDriverName(v.id),
        horse: v.horse || '—',
        expectedDate: v.expected_date ? v.expected_date.split(' ')[0] : '—', // Format date portion
        comment: v.comment || '—'
      }));

      return {
        date: dateStr,
        operatorName: getAuthUser()?.name || '',
        summary: {
          enrouteMine: enrouteMine.length,
          enrouteYard: enrouteYard.length,
          workshop: workshop.length,
          offloaded: offloaded.length,
          breakdown: breakdowns.length,
          inYard: inYard.length,
          total: enrouteMine.length + enrouteYard.length + workshop.length + offloaded.length + breakdowns.length + inYard.length
        },
        sections: {
          enrouteYard: mapper(enrouteYard),
          enrouteMine: mapper(enrouteMine),
          offloaded: mapper(offloaded),
          inYard: mapper(inYard),
          workshop: mapper(workshop),
          breakdown: mapper(breakdowns)
        }
      };
    }
  });

  const { data: fuelData, isLoading: loadingFuel } = useQuery({
    queryKey: ['reportFuel'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fuel_logs')
        .select('*, profiles!fuel_logs_reported_by_fkey(full_name)')
        .order('date', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    }
  });

  const defaultRange = getWeekRange();
  const [weeklyDateStart, setWeeklyDateStart] = useState(defaultRange.weekStart.split('T')[0]);
  const [weeklyDateEnd, setWeeklyDateEnd] = useState(defaultRange.weekEnd.split('T')[0]);

  const { data: weeklyData, isLoading: loadingWeekly } = useQuery({
    queryKey: ['reportWeekly', weeklyDateStart, weeklyDateEnd],
    queryFn: async () => {
      const startISO = new Date(weeklyDateStart + 'T00:00:00').toISOString();
      const endISO = new Date(weeklyDateEnd + 'T23:59:59').toISOString();

      const [tripsRes, workshopRes, fuelRes] = await Promise.all([
        supabase
          .from('trips')
          .select('*, profiles!trips_driver_id_fkey(full_name)')
          .gte('start_time', startISO)
          .lte('start_time', endISO)
          .order('start_time', { ascending: false }),
        supabase
          .from('workshop_logs')
          .select('*')
          .gte('date_entered', weeklyDateStart)
          .lte('date_entered', weeklyDateEnd),
        supabase
          .from('fuel_logs')
          .select('*')
          .gte('date', weeklyDateStart)
          .lte('date', weeklyDateEnd),
      ]);
      if (tripsRes.error) throw tripsRes.error;
      const trips = tripsRes.data;
      const workshopLogs = workshopRes.data || [];
      const fuelLogs = fuelRes.data || [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('system_role', ['DRIVER', 'OFFICER']);

      const driverMap = new Map((profiles || []).map((p: any) => [p.id, p.full_name]));

      const grouped: Record<string, any> = {};
      for (const trip of trips || []) {
        const id = trip.driver_id || 'unknown';
        if (!grouped[id]) {
          grouped[id] = { driver_id: id, driver_name: driverMap.get(id) || 'Unknown', total: 0, loaded: 0, empty: 0, score: 0 };
        }
        grouped[id].total++;
        if (trip.is_loaded_trip) grouped[id].loaded++;
        if (trip.is_empty_trip) grouped[id].empty++;
        grouped[id].score += (trip.is_empty_trip ? 1 : 0) + (trip.is_loaded_trip ? 1 : 0);
      }

      return {
        weekStart: weeklyDateStart,
        weekEnd: weeklyDateEnd,
        trips: trips || [],
        grouped: Object.values(grouped),
        summary: {
          totalTrips: trips?.length || 0,
          offloads: trips?.filter((t: any) => t.is_loaded_trip).length || 0,
          breakdowns: workshopLogs?.filter((w: any) => w.condition === 'Major Breakdown' || w.condition === 'Critical').length || 0,
          workshopEntries: workshopLogs?.length || 0,
          outOfFuel: fuelLogs?.filter((f: any) => f.reason_for_shortage).length || 0,
        },
      };
    }
  });

  const { data: hourlyData, isLoading: loadingHourly } = useQuery({
    queryKey: ['reportHourly'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hourly_tracking')
        .select('*')
        .order('fleet_no', { ascending: true });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        ...r,
        fleetNo: r.fleet_no,
        hourlyStatuses: r.hourly_statuses
      }));
    }
  });

  const { data: savedReports, isLoading: loadingReports } = useQuery({
    queryKey: ['savedReports', selectedDate],
    queryFn: () => getReportsByDate(selectedDate),
    enabled: !!selectedDate,
  });

  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState<string | null>(null);

  const handleGenerateReport = async () => {
    setGenerating(true);
    setGenMessage(null);
    const typeMap: Record<string, any> = { summary: 'trucking', daily: 'trucking', fuel: 'fuel_shortages', weekly: 'weekly_summary', hourly: 'trucking' };
    const result = await generateReport(typeMap[activeReport] as any);
    if (result.success) {
      setGenMessage(`Report saved (ID: ${result.report_id?.slice(0, 8)}...)`);
    } else {
      setGenMessage(`Error: ${result.error}`);
    }
    setGenerating(false);
    setTimeout(() => setGenMessage(null), 4000);
  };

  const handlePrint = () => window.print();

  const handleExportCSV = () => {
    const rows: any[][] = [];

    if (activeReport === 'summary' && summaryData) {
      rows.push(['Status', 'Total']);
      summaryData.summary.forEach((s: any) => rows.push([s.status, String(s.total)]));
      rows.push(['Grand Total', String(summaryData.summary.reduce((a: number, c: any) => a + c.total, 0))]);
    } else if (activeReport === 'daily' && dailyData) {
      rows.push(['S/N', 'Fleet No', 'Name', 'Expected Date', 'Comment']);
      const leftSections = ['enrouteYard', 'enrouteMine', 'offloaded', 'inYard', 'workshop', 'breakdown'];
      leftSections.forEach(sec => {
        const list = dailyData.sections?.[sec] || [];
        list.forEach((it: any) => {
          rows.push([
            String(it.sn || ''),
            String(it.fleet || ''),
            String(it.name || ''),
            String(it.expectedDate || ''),
            String(it.comment || '')
          ]);
        });
      });
    } else if (activeReport === 'fuel' && fuelData) {
      rows.push(['Date', 'Vehicle', 'Driver', 'Location', 'Litres Added', 'Fuel Before', 'Fuel After', 'Shortage Reason']);
      fuelData.forEach((f: any) => rows.push([
        f.date, f.vehicle_id, f.driver_name, f.location || '',
        String(f.litres_added), String(f.fuel_level_before), String(f.fuel_level_after),
        f.reason_for_shortage || ''
      ]));
    } else if (activeReport === 'weekly' && weeklyData) {
      rows.push(['Driver', 'Total Trips', 'Loaded', 'Empty', 'Score']);
      weeklyData.grouped.forEach((g: any) => rows.push([
        g.driver_name, String(g.total), String(g.loaded), String(g.empty),
        String(g.score || 0)
      ]));
    } else if (activeReport === 'hourly' && hourlyData) {
      rows.push(['Date', 'Trainer', 'Fleet No', 'Driver', '8:00', '8:00 Status', '9:00', '9:00 Status', '10:00', '10:00 Status', '11:00', '11:00 Status', '12:00', '12:00 Status', '13:00', '13:00 Status', '14:00', '14:00 Status', '15:00', '15:00 Status', '16:00', '16:00 Status', '17:00', '17:00 Status', 'Remark']);
      hourlyData.forEach((row: any) => {
        const rowData = [
          row.date, row.trainer, `H${row.fleetNo}`, row.driver
        ];
        ["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].forEach(h => {
          rowData.push(row.hours?.[h] || '');
          rowData.push(row.hourlyStatuses?.[h] || '');
        });
        rowData.push(row.remark || '');
        rows.push(rowData);
      });
    }

    const ws = XLSX.utils.aoa_to_sheet(rows.length > 0 ? rows : [['No Data Available']]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${activeReport.toUpperCase()} Report`);
    XLSX.writeFile(wb, `Kinetic_Logistics_${activeReport}_Report.xlsx`);
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar print:hidden">
        <div className="flex items-center gap-2 text-sm font-medium text-text-muted">
          <span>Kinetic Labs</span>
          <span className="mx-2">/</span>
          <span className="text-text-bright">Reports Hub</span>
          {activeReport === 'weekly' && (
            <div className="ml-4 flex items-center gap-2">
              <label className="text-[10px] text-text-muted font-bold">From:</label>
              <input
                type="date"
                value={weeklyDateStart}
                onChange={(e) => setWeeklyDateStart(e.target.value)}
                className="bg-bg-sidebar border border-border-subtle text-text-bright px-2 py-1 rounded-lg text-[10px] font-mono w-28"
              />
              <label className="text-[10px] text-text-muted font-bold">To:</label>
              <input
                type="date"
                value={weeklyDateEnd}
                onChange={(e) => setWeeklyDateEnd(e.target.value)}
                className="bg-bg-sidebar border border-border-subtle text-text-bright px-2 py-1 rounded-lg text-[10px] font-mono w-28"
              />
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerateReport}
            disabled={generating}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {generating ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {generating ? 'Saving...' : 'Generate & Save'}
          </button>
          {genMessage && (
            <span className={cn(
              "text-[10px] font-mono font-bold",
              genMessage.startsWith('Error') ? 'text-red-400' : 'text-emerald-400'
            )}>{genMessage}</span>
          )}
          <button
            onClick={handlePrint}
            className="bg-bg-surface border border-border-subtle text-text-bright px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-border-subtle transition-all"
          >
            <Printer size={16} /> Print
          </button>
          <button
            onClick={handleExportCSV}
            className="bg-text-bright text-bg-base px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Download size={16} /> Export Excel (.xlsx)
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 md:p-10 flex flex-col items-center gap-6">
        {/* Report Selector */}
        <div className="flex bg-bg-surface p-1 rounded-2xl border border-border-subtle print:hidden">
          <button
            onClick={() => setActiveReport('summary')}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              activeReport === 'summary' ? "bg-bg-sidebar text-text-bright shadow-lg" : "text-text-muted hover:text-text-bright"
            )}
          >
            <Calendar size={14} /> Summary
          </button>
          <button
            onClick={() => setActiveReport('daily')}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              activeReport === 'daily' ? "bg-bg-sidebar text-text-bright shadow-lg" : "text-text-muted hover:text-text-bright"
            )}
          >
            <Calendar size={14} /> Daily
          </button>
          <button
            onClick={() => setActiveReport('fuel')}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              activeReport === 'fuel' ? "bg-bg-sidebar text-text-bright shadow-lg" : "text-text-muted hover:text-text-bright"
            )}
          >
            <Fuel size={14} /> Fuel
          </button>
          <button
            onClick={() => setActiveReport('weekly')}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              activeReport === 'weekly' ? "bg-bg-sidebar text-text-bright shadow-lg" : "text-text-muted hover:text-text-bright"
            )}
          >
            <TrendingUp size={14} /> Weekly
          </button>
          <button
            onClick={() => setActiveReport('hourly')}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
              activeReport === 'hourly' ? "bg-bg-sidebar text-text-bright shadow-lg" : "text-text-muted hover:text-text-bright"
            )}
          >
            <Clock size={14} /> Hourly Tracker
          </button>
        </div>

        {/* Date Backtrack Bar */}
        <div className="w-full max-w-[1200px] flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <label className="text-xs text-text-muted font-bold">Backtrack Date:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setViewingSaved(null);
              }}
              className="bg-bg-surface border border-border-subtle text-text-bright px-3 py-1.5 rounded-xl text-xs font-mono"
            />
            {viewingSaved && (
              <button
                onClick={() => setViewingSaved(null)}
                className="flex items-center gap-1 text-xs text-text-muted hover:text-text-bright font-bold transition-colors"
              >
                <ArrowLeft size={14} /> Back to List
              </button>
            )}
          </div>
          {selectedDate && !viewingSaved && (
            <button
              onClick={() => { setSelectedDate(''); setViewingSaved(null); }}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-bold transition-colors"
            >
              ← Live Reports
            </button>
          )}
        </div>

        {/* Report Body */}
        {viewingSaved ? (
          <SavedReportViewer report={viewingSaved} onBack={() => setViewingSaved(null)} />
        ) : selectedDate && savedReports && savedReports.length > 0 ? (
          <SavedReportsList reports={savedReports} onSelect={setViewingSaved} isLoading={loadingReports} />
        ) : selectedDate ? (
          <div className="text-center py-20 text-text-muted font-mono text-sm">
            No saved reports found for{' '}
            {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.
            <div className="mt-2 text-xs text-text-muted/60">Use "Generate & Save" from the live view to create reports.</div>
          </div>
        ) : (
          <>
            {activeReport === 'summary' && <SummaryReport data={summaryData} isLoading={loadingSummary} />}
            {activeReport === 'daily' && <DailyReport data={dailyData} isLoading={loadingDaily} />}
            {activeReport === 'fuel' && <FuelReport data={fuelData} isLoading={loadingFuel} />}
            {activeReport === 'weekly' && <WeeklyReport data={weeklyData} isLoading={loadingWeekly} />}
            {activeReport === 'hourly' && <HourlyReport data={hourlyData} isLoading={loadingHourly} />}
          </>
        )}
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #report-print-area, #report-print-area * { visibility: visible; }
          #report-print-area { position: absolute; left: 0; top: 0; width: 100%; background: white !important; color: black !important; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </main>
  );
}

interface CellData {
  val: string | number;
  bg?: string;
  fg?: string;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  colSpan?: number;
  formula?: string;
}

function getColLetter(colIndex: number): string {
  let letter = "";
  let temp = colIndex;
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

function SpreadsheetToolbar({ filename, activeCellRef, activeCellValue, onPrint, onExport }: {
  filename: string;
  activeCellRef: string;
  activeCellValue: string;
  onPrint: () => void;
  onExport: () => void;
}) {
  return (
    <div className="w-full bg-[#f8f9fa] border-b border-[#e0e0e0] p-1.5 flex flex-col gap-1.5 text-xs text-gray-700 font-sans shrink-0 print:hidden select-none">
      {/* Title bar */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2">
          <div className="bg-[#0f9d58] text-white px-1.5 py-0.5 rounded font-black text-[10px]">SHEETS</div>
          <span className="font-semibold text-gray-800 text-[13px]">{filename}</span>
          <span className="text-[10px] text-gray-400 font-mono bg-gray-200/50 px-1 rounded">Saved to Cloud</span>
        </div>
      </div>
      
      {/* Menu / Actions bar */}
      <div className="flex items-center gap-4 px-2 border-t border-gray-200/50 pt-1 text-[11px] text-gray-505">
        <span className="hover:text-gray-800 cursor-pointer">File</span>
        <span className="hover:text-gray-800 cursor-pointer">Edit</span>
        <span className="hover:text-gray-800 cursor-pointer">View</span>
        <span className="hover:text-gray-800 cursor-pointer">Insert</span>
        <span className="hover:text-gray-800 cursor-pointer">Format</span>
        <span className="hover:text-gray-800 cursor-pointer">Data</span>
        <span className="hover:text-gray-800 cursor-pointer">Tools</span>
        <span className="hover:text-gray-800 cursor-pointer">Help</span>
      </div>

      {/* Formatting Toolbar */}
      <div className="flex items-center gap-2 bg-white border border-[#e0e0e0] rounded-lg p-1 shadow-sm mt-0.5">
        <button onClick={onPrint} className="p-1 hover:bg-gray-100 rounded text-gray-600 cursor-pointer" title="Print (Ctrl+P)">
          <Printer size={13} />
        </button>
        <button onClick={onExport} className="p-1 hover:bg-gray-100 rounded text-gray-600 cursor-pointer" title="Export Excel (.xlsx)">
          <Download size={13} />
        </button>
        <div className="w-[1px] h-4 bg-gray-300 mx-1" />
        <span className="px-1 text-[10px] font-mono text-gray-400 bg-gray-100 rounded">100%</span>
        <div className="w-[1px] h-4 bg-gray-300 mx-1" />
        <button className="p-1 hover:bg-gray-100 rounded text-gray-800 font-bold" title="Bold">B</button>
        <button className="p-1 hover:bg-gray-100 rounded text-gray-800 italic" title="Italic">I</button>
        <button className="p-1 hover:bg-gray-100 rounded text-gray-800 line-through" title="Strikethrough">S</button>
        <div className="w-[1px] h-4 bg-gray-300 mx-1" />
        <button className="p-1 hover:bg-gray-100 rounded flex items-center justify-center text-[10px] font-bold text-gray-700 bg-gray-50 border border-gray-200" title="Text Align">
          Align Left
        </button>
      </div>

      {/* Formula Bar */}
      <div className="flex items-center gap-1.5 bg-white border border-[#e0e0e0] rounded-lg p-1 mt-0.5 font-mono text-[11px]">
        <div className="bg-[#f1f3f4] text-gray-500 font-bold px-2 py-0.5 border-r border-[#e0e0e0] min-w-[45px] text-center">
          {activeCellRef}
        </div>
        <div className="text-[#1a73e8] font-bold px-1.5 select-none font-serif italic text-xs">fx</div>
        <div className="flex-1 px-2 py-0.5 bg-transparent border-none outline-none text-gray-800 text-[11px] truncate">
          {activeCellValue}
        </div>
      </div>
    </div>
  );
}

function SummaryReport({ data, isLoading }: { data: any, isLoading: boolean }) {
  if (isLoading || !data) return <Loader2 className="animate-spin mt-20" />;

  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);

  // Compute detail lists
  const offloadings = data.details.offloadings || [];
  const enrouteMine = data.details.enrouteMine || [];
  const enrouteLusaka = data.details.enrouteLusaka || [];
  const inYard = data.details.inYard || [];
  const breakdowns = data.details.breakdowns || [];
  const workshop = data.details.workshop || [];
  const outOfFuel = data.details.outOfFuel || [];

  const maxDetailLen = Math.max(
    offloadings.length,
    enrouteMine.length,
    enrouteLusaka.length,
    inYard.length,
    breakdowns.length,
    workshop.length,
    outOfFuel.length,
    10 // Minimum rows
  );

  // Build grid data (rows)
  const numRows = Math.max(maxDetailLen + 4, 15);
  const numCols = 22; // A to V

  // Initialize empty grid
  const grid: CellData[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => ({ val: "" }))
  );

  // Fill in column A-B (Summary Totals)
  grid[0][0] = { val: "SUMMARY REPORT", bold: true, align: "left", bg: "#f3f4f6" };
  grid[1][0] = { val: "Status", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" };
  grid[1][1] = { val: "Totals", bg: "#76933c", fg: "#ffffff", bold: true, align: "right" };

  data.summary.forEach((s: any, idx: number) => {
    grid[idx + 2][0] = { val: s.status, bold: true, align: "left" };
    grid[idx + 2][1] = { val: s.total, align: "right" };
  });

  const grandTotalRow = data.summary.length + 2;
  const grandTotal = data.summary.reduce((acc: number, curr: any) => acc + curr.total, 0);
  grid[grandTotalRow][0] = { val: "Grand Total", bold: true, bg: "#f3f4f6", align: "left" };
  grid[grandTotalRow][1] = { val: grandTotal, bold: true, bg: "#f3f4f6", align: "right", formula: `=SUM(B3:B${grandTotalRow})` };

  // Fill in Columns D-E (Offloadings)
  grid[0][3] = { val: "OFFLOADINGS", bold: true, align: "center", bg: "#0b2f61", fg: "#ffffff", colSpan: 2 };
  grid[1][3] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][4] = { val: "Status", bold: true, align: "left", bg: "#c4d79b" };
  offloadings.forEach((it: any, idx: number) => {
    grid[idx + 2][3] = { val: it.fleetNo, align: "center", bold: true };
    grid[idx + 2][4] = { val: it.status, align: "left" };
  });

  // Fill in Columns G-H (Enroute to Mine)
  grid[0][6] = { val: "ENROUTE TO MINE", bold: true, align: "center", bg: "#0b2f61", fg: "#ffffff", colSpan: 2 };
  grid[1][6] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][7] = { val: "Location", bold: true, align: "left", bg: "#c4d79b" };
  enrouteMine.forEach((it: any, idx: number) => {
    grid[idx + 2][6] = { val: it.fleetNo, align: "center", bold: true };
    grid[idx + 2][7] = { val: it.location, align: "left" };
  });

  // Fill in Columns J-K (Enroute to Lusaka)
  grid[0][9] = { val: "ENROUTE TO LUSAKA", bold: true, align: "center", bg: "#0b2f61", fg: "#ffffff", colSpan: 2 };
  grid[1][9] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][10] = { val: "Location", bold: true, align: "left", bg: "#c4d79b" };
  enrouteLusaka.forEach((it: any, idx: number) => {
    grid[idx + 2][9] = { val: it.fleetNo, align: "center", bold: true };
    grid[idx + 2][10] = { val: it.location, align: "left" };
  });

  // Fill in Columns M-N (Breakdowns)
  grid[0][12] = { val: "BREAKDOWNS", bold: true, align: "center", bg: "#0b2f61", fg: "#ffffff", colSpan: 2 };
  grid[1][12] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][13] = { val: "Status", bold: true, align: "left", bg: "#c4d79b" };
  breakdowns.forEach((it: any, idx: number) => {
    grid[idx + 2][12] = { val: it.fleetNo, align: "center", bold: true, fg: "#ef4444" };
    grid[idx + 2][13] = { val: it.status, align: "left", fg: "#ef4444" };
  });

  // Fill in Columns P-Q (Workshop)
  grid[0][15] = { val: "WORKSHOP", bold: true, align: "center", bg: "#0b2f61", fg: "#ffffff", colSpan: 2 };
  grid[1][15] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][16] = { val: "Status", bold: true, align: "left", bg: "#c4d79b" };
  workshop.forEach((it: any, idx: number) => {
    grid[idx + 2][15] = { val: it.fleetNo, align: "center", bold: true };
    grid[idx + 2][16] = { val: it.status, align: "left" };
  });

  // Fill in Columns S-T (Out of Fuel)
  grid[0][18] = { val: "OUT OF FUEL", bold: true, align: "center", bg: "#f97316", fg: "#ffffff", colSpan: 2 };
  grid[1][18] = { val: "Fleet No.", bold: true, align: "center", bg: "#febb7a" };
  grid[1][19] = { val: "Status", bold: true, align: "left", bg: "#febb7a" };
  outOfFuel.forEach((it: any, idx: number) => {
    grid[idx + 2][18] = { val: it.fleetNo, align: "center", bold: true, fg: "#ea580c" };
    grid[idx + 2][19] = { val: it.status, align: "left", fg: "#ea580c" };
  });

  // Fill in Columns U-V (In the Yard)
  grid[0][20] = { val: "IN THE YARD", bold: true, align: "center", bg: "#4338CA", fg: "#ffffff", colSpan: 2 };
  grid[1][20] = { val: "Fleet No.", bold: true, align: "center", bg: "#c4d79b" };
  grid[1][21] = { val: "Status", bold: true, align: "left", bg: "#c4d79b" };
  inYard.forEach((it: any, idx: number) => {
    grid[idx + 2][20] = { val: it.fleetNo, align: "center", bold: true };
    grid[idx + 2][21] = { val: it.status, align: "left" };
  });

  // Determine active cell text representation
  let activeCellRef = "A1";
  let activeCellValue = "";
  if (selectedCell) {
    activeCellRef = `${getColLetter(selectedCell.c)}${selectedCell.r + 1}`;
    const cell = grid[selectedCell.r][selectedCell.c];
    activeCellValue = cell ? String(cell.formula || cell.val || "") : "";
  } else {
    activeCellRef = "A1";
    activeCellValue = String(grid[0][0]?.val || "");
  }

  const handlePrint = () => window.print();

  const handleExportCSV = () => {
    const aoa = grid.map(row => row.map(cell => cell ? (cell.val !== undefined && cell.val !== null ? cell.val : "") : ""));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Summary Report");
    XLSX.writeFile(wb, `Kinetic_Logistics_Summary_${data.date.replace(/\s+/g, '_')}.xlsx`);
  };

  return (
    <div id="report-print-area" className="w-full max-w-[1200px] bg-white text-black shadow-2xl rounded-none md:rounded-lg overflow-hidden border border-gray-300 flex flex-col h-[600px]">
      <SpreadsheetToolbar
        filename={`Kinetic_Logistics_Summary_${data.date.replace(/\s+/g, '_')}.xlsx`}
        activeCellRef={activeCellRef}
        activeCellValue={activeCellValue}
        onPrint={handlePrint}
        onExport={handleExportCSV}
      />
      
      {/* Spreadsheet Grid Container */}
      <div className="flex-1 overflow-auto bg-[#e1dfdd] p-[1px]">
        <table className="border-collapse bg-white font-sans text-[11px] min-w-max select-none">
          <thead>
            {/* Column letters */}
            <tr className="bg-[#f3f3f3] select-none h-6">
              <th className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center sticky left-0 z-20 w-10 min-w-[40px]"></th>
              {Array.from({ length: numCols }).map((_, colIdx) => (
                <th key={colIdx} className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center w-[120px] min-w-[80px]">
                  {getColLetter(colIdx)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rIdx) => (
              <tr key={rIdx} className="h-6">
                {/* Row number */}
                <td className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center sticky left-0 z-10 w-10 min-w-[40px] font-bold select-none">
                  {rIdx + 1}
                </td>
                {row.map((cell, cIdx) => {
                  // Skip cell if covered by colSpan in previous cell
                  if (cell.colSpan && cell.colSpan > 1) {
                    const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                    return (
                      <td
                        key={cIdx}
                        colSpan={cell.colSpan}
                        onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                        className={cn(
                          "border border-[#d3d3d3] px-2 py-0.5 text-xs truncate relative cursor-cell",
                          isSelected ? "outline outline-2 outline-[#1a73e8] z-30" : ""
                        )}
                        style={{
                          backgroundColor: cell.bg || 'transparent',
                          color: cell.fg || '#000000',
                          fontWeight: cell.bold ? 'bold' : 'normal',
                          textAlign: cell.align || 'left'
                        }}
                      >
                        {cell.val}
                      </td>
                    );
                  }
                  
                  // Check if this cell is skipped because of colSpan on a previous cell
                  let isSkipped = false;
                  for (let i = 1; i < numCols; i++) {
                    if (cIdx - i >= 0) {
                      const prevCell = row[cIdx - i];
                      if (prevCell.colSpan && prevCell.colSpan > i) {
                        isSkipped = true;
                        break;
                      }
                    }
                  }
                  if (isSkipped) return null;

                  const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                  return (
                    <td
                      key={cIdx}
                      onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                      className={cn(
                        "border border-[#d3d3d3] px-2 py-0.5 text-[11px] truncate relative cursor-cell",
                        isSelected ? "outline outline-2 outline-[#1a73e8] z-30" : ""
                      )}
                      style={{
                        backgroundColor: cell.bg || 'transparent',
                        color: cell.fg || '#000000',
                        fontWeight: cell.bold ? 'bold' : 'normal',
                        textAlign: cell.align || 'left'
                      }}
                    >
                      {cell.val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DailyReport({ data, isLoading }: { data: any, isLoading: boolean }) {
  if (isLoading || !data) return <Loader2 className="animate-spin mt-20" />;

  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);

  // Compute Left Rows
  const leftRows: CellData[][] = [];
  
  // Row 1 (index 0): Date
  leftRows.push([
    { val: "" }, { val: "" }, { val: data.date, fg: "#1d4ed8", bold: true, align: "center" }, { val: "" }, { val: "" }
  ]);

  // Row 2 (index 1): Operator Name & Header
  leftRows.push([
    { val: "" },
    { val: data.operatorName, bold: true, align: "left" },
    { val: "ENROUTE TO THE YARD", bg: "#0b2f61", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);

  // Row 3 (index 2): Headers
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "NAME", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "EXPECTED DATE OF ARRIVAL", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);

  // Row 4 onwards: enrouteYard items
  const enrouteYardList = data.sections.enrouteYard || [];
  enrouteYardList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center" },
      { val: it.fleet, align: "center", bold: true },
      { val: it.name, align: "left" },
      { val: it.expectedDate, align: "center" },
      { val: it.comment, align: "left" }
    ]);
  });

  // Pad leftRows to ensure we don't start ENROUTE TO THE MINE before row 8 (index 7)
  while (leftRows.length < 7) {
    leftRows.push([
      { val: "" }, { val: "" }, { val: "" }, { val: "" }, { val: "" }
    ]);
  }

  // Row 8 (index 7): ENROUTE TO THE MINE header
  leftRows.push([
    { val: "" },
    { val: "" },
    { val: "ENROUTE TO THE MINE", bg: "#0b2f61", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);

  // Row 9 (index 8): Headers
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "NAME", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "EXPECTED DATE TO REACH THE MINE", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);

  // Row 10 onwards: enrouteMine items
  const enrouteMineList = data.sections.enrouteMine || [];
  enrouteMineList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center" },
      { val: it.fleet, align: "center", bold: true },
      { val: it.name, align: "left" },
      { val: it.expectedDate, align: "center" },
      { val: it.comment, align: "left" }
    ]);
  });

  // Offloaded section
  leftRows.push([
    { val: "" },
    { val: "" },
    { val: "OFFLOADED TRUCKS", bg: "#24a0ed", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "NAME", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "OFFLOADING DATE", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);
  const offloadedList = data.sections.offloaded || [];
  offloadedList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center" },
      { val: it.fleet, align: "center", bold: true },
      { val: it.name, align: "left" },
      { val: it.expectedDate, align: "center" },
      { val: it.comment, align: "left" }
    ]);
  });

  // Trucks in Yard section
  leftRows.push([
    { val: "" },
    { val: "" },
    { val: "TRUCKS IN THE YARD", bg: "#0b2f61", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "NAME", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "EXPECTED DATE OF DISPATCH", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);
  const inYardList = data.sections.inYard || [];
  inYardList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center" },
      { val: it.fleet, align: "center", bold: true },
      { val: it.name, align: "left" },
      { val: it.expectedDate || "", align: "center" },
      { val: it.comment, align: "left" }
    ]);
  });

  // Workshop section
  leftRows.push([
    { val: "" },
    { val: "" },
    { val: "TRUCKS AT THE WORKSHOP", bg: "#0b2f61", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "HORSE", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "EXPECTED DATE OF REPAIR/OUT", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);
  const workshopList = data.sections.workshop || [];
  workshopList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center" },
      { val: it.fleet, align: "center", bold: true },
      { val: it.name, align: "left" },
      { val: it.expectedDate || "", align: "center" },
      { val: it.comment, align: "left" }
    ]);
  });

  // Breakdowns section
  leftRows.push([
    { val: "" },
    { val: "" },
    { val: "TRUCKS WITH BREAKDOWNS", bg: "#0b2f61", fg: "#ffffff", bold: true, align: "center", colSpan: 3 }
  ]);
  leftRows.push([
    { val: "S/N", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "FLLET", bg: "#76933c", fg: "#ffffff", bold: true, align: "center" },
    { val: "HORSE", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" },
    { val: "", bg: "#76933c", fg: "#ffffff" },
    { val: "COMMENT", bg: "#76933c", fg: "#ffffff", bold: true, align: "left" }
  ]);
  const breakdownList = data.sections.breakdown || [];
  breakdownList.forEach((it: any) => {
    leftRows.push([
      { val: it.sn, align: "center", fg: "#ef4444", bold: true },
      { val: it.fleet, align: "center", fg: "#ef4444", bold: true },
      { val: it.name, align: "left", fg: "#ef4444", bold: true },
      { val: "", fg: "#ef4444" },
      { val: it.comment, align: "left", fg: "#ef4444", bold: true }
    ]);
  });

  // Compute Right Rows
  const rightRows: CellData[][] = [];
  
  // Row 1 (Excel row 1)
  rightRows.push([
    { val: "" }, { val: "" }
  ]);

  // Row 2 (Excel row 2)
  rightRows.push([
    { val: `SUMMARY REPORT ${data.date}`, bg: "#ffbf00", fg: "#000000", bold: true, align: "center" },
    { val: "NUMBER OF TRUCKS", bg: "#ffbf00", fg: "#000000", bold: true, align: "center" }
  ]);

  // Row 3
  rightRows.push([
    { val: "TRUCKS ENROUTE TO THE MINE", align: "left" },
    { val: data.summary.enrouteMine, align: "right" }
  ]);

  // Row 4
  rightRows.push([
    { val: "TRUCKS ENROUTE TO THE YARD", align: "left" },
    { val: data.summary.enrouteYard, align: "right" }
  ]);

  // Row 5
  rightRows.push([
    { val: "WORKSHOP", align: "left" },
    { val: data.summary.workshop, align: "right" }
  ]);

  // Row 6
  rightRows.push([
    { val: "TRUCKS OFFLOADED", align: "left" },
    { val: data.summary.offloaded, align: "right" }
  ]);

  // Row 7
  rightRows.push([
    { val: "TRUCKS WITH BREAKDOWN", align: "left" },
    { val: data.summary.breakdown, align: "right" }
  ]);

  // Row 8
  rightRows.push([
    { val: "TRUCKS IN THE YARD", align: "left" },
    { val: data.summary.inYard, align: "right" }
  ]);

  // Row 9
  rightRows.push([
    { val: "TOTAL", bold: true, align: "left" },
    { val: data.summary.total, bold: true, align: "right", formula: "=SUM(H3:H8)" }
  ]);

  // Combine Grid
  const numRows = Math.max(leftRows.length, rightRows.length, 30);
  const numCols = 8; // A to H
  const grid: CellData[][] = Array.from({ length: numRows }, () =>
    Array.from({ length: numCols }, () => ({ val: "" }))
  );

  // Fill left columns (0 to 4)
  leftRows.forEach((row, rIdx) => {
    row.forEach((cell, cIdx) => {
      grid[rIdx][cIdx] = cell;
    });
  });

  // Fill right columns (6 to 7)
  rightRows.forEach((row, rIdx) => {
    row.forEach((cell, cIdx) => {
      grid[rIdx][cIdx + 6] = cell;
    });
  });

  // Active cell state
  let activeCellRef = "A1";
  let activeCellValue = "";
  if (selectedCell) {
    activeCellRef = `${getColLetter(selectedCell.c)}${selectedCell.r + 1}`;
    const cell = grid[selectedCell.r][selectedCell.c];
    activeCellValue = cell ? String(cell.formula || cell.val || "") : "";
  } else {
    activeCellRef = "A1";
    activeCellValue = String(grid[0][0]?.val || "");
  }

  const handlePrint = () => window.print();

  const handleExportCSV = () => {
    const aoa = grid.map(row => row.map(cell => cell ? (cell.val !== undefined && cell.val !== null ? cell.val : "") : ""));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Daily Report");
    XLSX.writeFile(wb, `Kinetic_Logistics_Daily_${data.date.replace(/\s+/g, '_')}.xlsx`);
  };

  return (
    <div id="report-print-area" className="w-full max-w-[1200px] bg-white text-black shadow-2xl rounded-none md:rounded-lg overflow-hidden border border-gray-300 flex flex-col h-[600px]">
      <SpreadsheetToolbar
        filename={`Kinetic_Logistics_Daily_${data.date.replace(/\s+/g, '_')}.xlsx`}
        activeCellRef={activeCellRef}
        activeCellValue={activeCellValue}
        onPrint={handlePrint}
        onExport={handleExportCSV}
      />
      
      {/* Spreadsheet Grid Container */}
      <div className="flex-1 overflow-auto bg-[#e1dfdd] p-[1px]">
        <table className="border-collapse bg-white font-sans text-[11px] min-w-max select-none">
          <thead>
            {/* Column letters */}
            <tr className="bg-[#f3f3f3] select-none h-6">
              <th className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center sticky left-0 z-20 w-10 min-w-[40px]"></th>
              {Array.from({ length: numCols }).map((_, colIdx) => {
                let w = "120px";
                if (colIdx === 0) w = "40px";
                if (colIdx === 1) w = "60px";
                if (colIdx === 2) w = "180px";
                if (colIdx === 3) w = "180px";
                if (colIdx === 4) w = "220px";
                if (colIdx === 5) w = "30px";
                if (colIdx === 6) w = "200px";
                if (colIdx === 7) w = "100px";
                return (
                  <th
                    key={colIdx}
                    className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center"
                    style={{ width: w }}
                  >
                    {getColLetter(colIdx)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, rIdx) => (
              <tr key={rIdx} className="h-6">
                {/* Row number */}
                <td className="bg-[#f3f3f3] text-gray-500 border border-[#cccccc] font-normal text-[10px] text-center sticky left-0 z-10 w-10 min-w-[40px] font-bold select-none">
                  {rIdx + 1}
                </td>
                {row.map((cell, cIdx) => {
                  // Skip cell if covered by colSpan in previous cell
                  if (cell.colSpan && cell.colSpan > 1) {
                    const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                    return (
                      <td
                        key={cIdx}
                        colSpan={cell.colSpan}
                        onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                        className={cn(
                          "border border-[#d3d3d3] px-2 py-0.5 text-[11px] truncate relative cursor-cell",
                          isSelected ? "outline outline-2 outline-[#1a73e8] z-30" : ""
                        )}
                        style={{
                          backgroundColor: cell.bg || 'transparent',
                          color: cell.fg || '#000000',
                          fontWeight: cell.bold ? 'bold' : 'normal',
                          textAlign: cell.align || 'left'
                        }}
                      >
                        {cell.val}
                      </td>
                    );
                  }
                  
                  // Check if this cell is skipped because of colSpan on a previous cell
                  let isSkipped = false;
                  for (let i = 1; i < numCols; i++) {
                    if (cIdx - i >= 0) {
                      const prevCell = row[cIdx - i];
                      if (prevCell.colSpan && prevCell.colSpan > i) {
                        isSkipped = true;
                        break;
                      }
                    }
                  }
                  if (isSkipped) return null;

                  const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx;
                  return (
                    <td
                      key={cIdx}
                      onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                      className={cn(
                        "border border-[#d3d3d3] px-2 py-0.5 text-[11px] truncate relative cursor-cell",
                        isSelected ? "outline outline-2 outline-[#1a73e8] z-30" : ""
                      )}
                      style={{
                        backgroundColor: cell.bg || 'transparent',
                        color: cell.fg || '#000000',
                        fontWeight: cell.bold ? 'bold' : 'normal',
                        textAlign: cell.align || 'left'
                      }}
                    >
                      {cell.val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FuelReport({ data, isLoading }: { data: any, isLoading: boolean }) {
  if (isLoading || !data) return <Loader2 className="animate-spin mt-20" />;

  const shortages = data.filter((f: any) => f.reason_for_shortage);
  const totalLitres = data.reduce((sum: number, f: any) => sum + Number(f.litres_added || 0), 0);

  return (
    <div id="report-print-area" className="w-full max-w-[1200px] space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <div className="bg-bg-surface border border-border-subtle p-5 rounded-2xl">
          <div className="text-2xl font-black text-text-bright">{data.length}</div>
          <div className="text-xs text-text-muted font-medium">Total Fuel Logs</div>
        </div>
        <div className="bg-bg-surface border border-border-subtle p-5 rounded-2xl">
          <div className="text-2xl font-black text-text-bright">{totalLitres.toFixed(0)}L</div>
          <div className="text-xs text-text-muted font-medium">Total Litres Added</div>
        </div>
        <div className="bg-bg-surface border border-border-subtle p-5 rounded-2xl">
          <div className="text-2xl font-black text-amber-400">{shortages.length}</div>
          <div className="text-xs text-text-muted font-medium">Shortages Reported</div>
        </div>
        <div className="bg-bg-surface border border-border-subtle p-5 rounded-2xl">
          <div className="text-2xl font-black text-emerald-400">
            {data.length > 0 ? ((data.length - shortages.length) / data.length * 100).toFixed(0) : 0}%
          </div>
          <div className="text-xs text-text-muted font-medium">Clean Refuels</div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-border-subtle">
          <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Fuel Log Records</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
              <tr>
                <th className="p-3 font-normal">Date</th>
                <th className="p-3 font-normal">Vehicle</th>
                <th className="p-3 font-normal">Driver</th>
                <th className="p-3 font-normal">Location</th>
                <th className="p-3 font-normal text-right">Litres</th>
                <th className="p-3 font-normal text-right">Before</th>
                <th className="p-3 font-normal text-right">After</th>
                <th className="p-3 font-normal">Shortage Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {data.map((f: any) => (
                <tr key={f.id} className="hover:bg-border-subtle/10 transition-colors">
                  <td className="p-3 font-mono text-text-muted">{f.date}</td>
                  <td className="p-3 font-mono font-bold text-text-bright">{f.vehicle_id}</td>
                  <td className="p-3 text-text-bright">{f.driver_name}</td>
                  <td className="p-3 text-text-muted">{f.location || '—'}</td>
                  <td className="p-3 text-right font-mono font-bold text-text-bright">{f.litres_added}L</td>
                  <td className="p-3 text-right font-mono text-text-muted">{f.fuel_level_before}%</td>
                  <td className="p-3 text-right font-mono text-text-muted">{f.fuel_level_after}%</td>
                  <td className="p-3">
                    {f.reason_for_shortage ? (
                      <span className="text-amber-400 font-bold text-[10px]">{f.reason_for_shortage}</span>
                    ) : (
                      <span className="text-emerald-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WeeklyReport({ data, isLoading }: { data: any; isLoading: boolean }) {
  return (
    <div id="report-print-area" className="w-full max-w-[1200px] space-y-6">

      {isLoading ? (
        <Loader2 className="animate-spin mt-10 self-center" />
      ) : !data ? (
        <div className="text-center py-20 text-text-muted font-mono text-sm">No data available for this period.</div>
      ) : (
        <>
          {/* Summary Stats */}
          {data.summary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-bg-surface border border-border-subtle p-4 rounded-2xl">
                <div className="text-2xl font-black text-text-bright">{data.summary.totalTrips}</div>
                <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-0.5">Trips</div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-4 rounded-2xl">
                <div className="text-2xl font-black text-emerald-400">{data.summary.offloads}</div>
                <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-0.5">Offloads</div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-4 rounded-2xl">
                <div className="text-2xl font-black text-red-400">{data.summary.breakdowns}</div>
                <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-0.5">Breakdowns</div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-4 rounded-2xl">
                <div className="text-2xl font-black text-amber-400">{data.summary.workshopEntries}</div>
                <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-0.5">Workshop</div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-4 rounded-2xl">
                <div className="text-2xl font-black text-orange-400">{data.summary.outOfFuel}</div>
                <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider mt-0.5">Out of Fuel</div>
              </div>
            </div>
          )}

          <div className="bg-bg-surface border border-border-subtle p-5 rounded-2xl flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Weekly Scoring Summary</h3>
              <p className="text-xs text-text-muted mt-0.5">1+1 scoring: Base trip (1 pt) + Loaded trip (1 pt)</p>
            </div>
            <span className="text-[10px] text-text-muted font-mono">
              {new Date(data.weekStart).toLocaleDateString()} – {new Date(data.weekEnd).toLocaleDateString()}
            </span>
          </div>

          <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                  <tr>
                    <th className="p-3 font-normal">Driver</th>
                    <th className="p-3 font-normal text-center">Total Trips</th>
                    <th className="p-3 font-normal text-center">Loaded</th>
                    <th className="p-3 font-normal text-center">Empty</th>
                    <th className="p-3 font-normal text-center">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data.grouped.map((g: any) => {
                    const score = g.score;
                    return (
                      <tr key={g.driver_id} className="hover:bg-border-subtle/10 transition-colors">
                        <td className="p-3 font-bold text-text-bright">{g.driver_name}</td>
                        <td className="p-3 text-center font-mono text-text-muted">{g.total}</td>
                        <td className="p-3 text-center font-mono text-emerald-400">{g.loaded}</td>
                        <td className="p-3 text-center font-mono text-amber-400">{g.empty}</td>
                        <td className="p-3 text-center">
                          <span className={cn(
                            "text-lg font-black",
                            score >= 3 ? "text-emerald-400" : score >= 2 ? "text-amber-400" : "text-red-400"
                          )}>{score}</span>
                        </td>
                      </tr>
                    );
                  })}
                  {data.grouped.length === 0 && (
                    <tr><td colSpan={5} className="p-8 text-center text-text-muted font-mono">No trips recorded this period.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Trips */}
          <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-border-subtle">
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Recent Trips</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                  <tr>
                    <th className="p-3 font-normal">Time</th>
                    <th className="p-3 font-normal">Truck</th>
                    <th className="p-3 font-normal">Driver</th>
                    <th className="p-3 font-normal">Route</th>
                    <th className="p-3 font-normal text-center">Empty</th>
                    <th className="p-3 font-normal text-center">Loaded</th>
                    <th className="p-3 font-normal text-center">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data.trips.slice(0, 50).map((t: any) => {
                    const score = (t.is_empty_trip ? 1 : 0) + (t.is_loaded_trip ? 1 : 0);
                    const route = [t.route_origin, t.route_destination].filter(Boolean).join(' → ');
                    return (
                      <tr key={t.id} className="hover:bg-border-subtle/10 transition-colors">
                        <td className="p-3 font-mono text-[10px] text-text-muted">{new Date(t.start_time).toLocaleString()}</td>
                        <td className="p-3 font-mono font-bold text-text-bright">{t.truck_id}</td>
                        <td className="p-3 text-text-bright">{t.profiles?.full_name || 'Unknown'}</td>
                        <td className="p-3 text-text-muted">{route || '—'}</td>
                        <td className="p-3 text-center">{t.is_empty_trip ? <span className="text-amber-400 font-bold">✓</span> : '—'}</td>
                        <td className="p-3 text-center">{t.is_loaded_trip ? <span className="text-emerald-400 font-bold">✓</span> : '—'}</td>
                        <td className="p-3 text-center font-mono font-bold">{score}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function HourlyReport({ data, isLoading }: { data: any, isLoading: boolean }) {
  if (isLoading || !data) return <Loader2 className="animate-spin mt-20" />;

  const hours = ["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

  return (
    <div id="report-print-area" className="w-full max-w-[1400px] bg-white text-black p-8 shadow-2xl rounded-none md:rounded-lg overflow-hidden font-sans border border-gray-200">
      <div className="flex justify-between items-start mb-8 pb-8 border-b border-gray-100">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tighter text-black mb-1">Hourly Position Tracking Report</h1>
          <p className="text-xs text-gray-500 font-mono">GPS TRACKER ARCHIVE • Generated {new Date().toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase font-bold text-gray-400 mb-1">Generated by</div>
          <div className="text-xs font-bold">Systems Oracle v2.4.0</div>
        </div>
      </div>

      <div className="overflow-x-auto w-full border border-gray-300 rounded-lg">
        <table className="w-full border-collapse text-[10px] min-w-[1200px]">
          <thead>
            <tr className="bg-[#1a3a3a] text-white">
              <th className="border border-gray-300 p-2 text-left">S/N</th>
              <th className="border border-gray-300 p-2 text-left">DATE</th>
              <th className="border border-gray-300 p-2 text-left">TRAINER</th>
              <th className="border border-gray-300 p-2 text-left">FLEET</th>
              <th className="border border-gray-300 p-2 text-left">DRIVER</th>
              {hours.map((h) => (
                <Fragment key={h}>
                  <th className="border border-gray-300 p-2 text-center bg-[#254646]">{h}</th>
                  <th className="border border-gray-300 p-2 text-center bg-[#2f5555]">STATUS</th>
                </Fragment>
              ))}
              <th className="border border-gray-300 p-2 text-left">REMARK (CHIEF COMMENT)</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row: any, idx: number) => (
              <tr key={row.id || idx} className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="border border-gray-300 p-2 text-center font-mono text-gray-500">{idx + 1}</td>
                <td className="border border-gray-300 p-2 font-mono text-gray-600">{row.date}</td>
                <td className="border border-gray-300 p-2 uppercase font-medium">{row.trainer}</td>
                <td className="border border-gray-300 p-2 font-bold font-mono">H{row.fleetNo}</td>
                <td className="border border-gray-300 p-2 uppercase font-medium text-emerald-800">{row.driver}</td>
                {hours.map((h) => {
                  const statusVal = row.hourlyStatuses?.[h] || row.status || '';
                  const statusColor = statusVal === "Enroute to Yard" ? "text-blue-600 font-bold"
                    : statusVal === "Enroute to Mine" ? "text-green-600 font-bold"
                    : statusVal === "Loaded" || statusVal === "Offloaded" ? "text-teal-600 font-bold"
                    : statusVal === "In the Yard" ? "text-indigo-600 font-bold"
                    : statusVal === "Breakdown" ? "text-red-600 font-bold"
                    : statusVal === "Workshop" ? "text-yellow-600 font-bold"
                    : statusVal === "Out of Fuel" ? "text-orange-600 font-bold"
                    : "";
                  return (
                    <Fragment key={h}>
                      <td className="border border-gray-300 p-2 text-center uppercase font-mono">{row.hours?.[h] || '—'}</td>
                      <td className={cn("border border-gray-300 p-2 text-center text-[9px] uppercase", statusColor)}>{statusVal || '—'}</td>
                    </Fragment>
                  );
                })}
                <td className="border border-gray-300 p-2 uppercase font-mono text-gray-700">{row.remark || '—'}</td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={5 + hours.length * 2 + 1} className="p-8 text-center text-gray-500 font-mono">
                  No hourly position updates found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-12 pt-8 border-t border-gray-100 text-[8px] text-gray-400 italic flex justify-between">
        <p>CONFIDENTIAL • KINETIC LABS INTERNAL ONLY</p>
        <p>Page 1 of 1</p>
      </div>
    </div>
  );
}

function SavedReportsList({ reports, onSelect, isLoading }: { reports: any[]; onSelect: (r: any) => void; isLoading: boolean }) {
  if (isLoading) return <Loader2 className="animate-spin mt-20" />;

  return (
    <div className="w-full max-w-[1200px] space-y-4">
      <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">
        Saved Reports ({reports.length})
      </h3>
      <div className="grid gap-3">
        {reports.map((r) => {
          const isLiveFleet = r.report_type === 'live_fleet' || r.data?.isLiveFleet;
          const typeIcon = r.report_type === 'fuel_shortages' ? <Fuel size={16} />
            : r.report_type === 'weekly_summary' ? <TrendingUp size={16} />
            : isLiveFleet ? <Truck size={16} />
            : <FileText size={16} />;
          const typeLabel = isLiveFleet ? 'Live Fleet Status'
            : r.report_type === 'trucking' ? 'Trucking'
            : r.report_type === 'maintenance' ? 'Maintenance'
            : r.report_type === 'fuel_shortages' ? 'Fuel Shortages'
            : r.report_type === 'weekly_summary' ? 'Weekly Summary'
            : r.report_type;
          return (
            <div key={r.id} className="bg-bg-surface border border-border-subtle rounded-2xl p-4 flex items-center justify-between hover:bg-border-subtle/20 transition-colors">
              <div className="flex items-center gap-4">
                <div className="text-text-muted">{typeIcon}</div>
                <div>
                  <div className="text-sm font-bold text-text-bright">{typeLabel}</div>
                  <div className="text-[10px] text-text-muted font-mono">
                    {new Date(r.generated_at).toLocaleString('en-GB')} — {r.status}
                  </div>
                  <div className="text-[10px] text-text-muted/60 font-mono">
                    Period: {new Date(r.period_start + 'T00:00:00').toLocaleDateString('en-GB')} – {new Date(r.period_end + 'T00:00:00').toLocaleDateString('en-GB')}
                  </div>
                </div>
              </div>
              <button
                onClick={() => onSelect(r)}
                className="bg-text-bright text-bg-base px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity"
              >
                View
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SavedReportViewer({ report, onBack }: { report: any; onBack: () => void }) {
  const d = report.data;
  const isLiveFleet = report.report_type === 'live_fleet' || d?.isLiveFleet;
  const typeLabel = isLiveFleet ? 'Live Fleet Status'
    : report.report_type === 'trucking' ? 'Trucking'
    : report.report_type === 'maintenance' ? 'Maintenance'
    : report.report_type === 'fuel_shortages' ? 'Fuel Shortages'
    : report.report_type === 'weekly_summary' ? 'Weekly Summary'
    : report.report_type;

  const periodStart = new Date(report.period_start + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const periodEnd = new Date(report.period_end + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const generatedAt = new Date(report.generated_at).toLocaleString('en-GB');

  return (
    <div id="report-print-area" className="w-full max-w-[1200px] bg-white text-black p-8 shadow-2xl rounded-none md:rounded-lg overflow-hidden font-sans border border-gray-200">
      {/* Header */}
      <div className="flex justify-between items-start mb-6 pb-6 border-b border-gray-100 print:hidden">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tighter text-black mb-1">{typeLabel} Report</h1>
          <p className="text-xs text-gray-500 font-mono">Period: {periodStart} – {periodEnd}</p>
          <p className="text-xs text-gray-400 font-mono mt-0.5">Generated: {generatedAt}</p>
        </div>
        <button onClick={onBack} className="text-[10px] text-gray-500 hover:text-gray-800 border border-gray-300 px-3 py-1.5 rounded-lg font-bold transition-colors">
          ← Back to List
        </button>
      </div>

      {/* Trucking Report */}
      {report.report_type === 'trucking' && !isLiveFleet && d && (
        <div className="space-y-8">
          {d.summary && (
            <div className="max-w-[300px]">
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Vehicle Summary</h2>
              <table className="w-full border-collapse border border-gray-300 text-xs">
                <thead>
                  <tr className="bg-[#4a7c2c] text-white">
                    <th className="border border-gray-300 p-2 text-left uppercase">Status</th>
                    <th className="border border-gray-300 p-2 text-right uppercase">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(d.summary).map(([key, val]) => (
                    <tr key={key} className="border-t border-gray-200">
                      <td className="p-2 font-bold capitalize">{key.replace(/_/g, ' ')}</td>
                      <td className="p-2 text-right font-mono">{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {d.trips && d.trips.length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Trips ({d.tripCount || d.trips.length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1.5 text-left">Time</th>
                      <th className="border border-gray-300 p-1.5 text-left">Truck</th>
                      <th className="border border-gray-300 p-1.5 text-left">Driver</th>
                      <th className="border border-gray-300 p-1.5 text-left">Route</th>
                      <th className="border border-gray-300 p-1.5 text-center">Loaded</th>
                      <th className="border border-gray-300 p-1.5 text-center">Empty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(d.trips || []).slice(0, 100).map((t: any, i: number) => (
                      <tr key={t.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1.5 font-mono">{new Date(t.start_time).toLocaleString('en-GB')}</td>
                        <td className="border border-gray-300 p-1.5 font-bold">{t.truck_id}</td>
                        <td className="border border-gray-300 p-1.5">{t.profiles?.full_name || 'Unknown'}</td>
                        <td className="border border-gray-300 p-1.5">{[t.route_origin, t.route_destination].filter(Boolean).join(' → ') || '—'}</td>
                        <td className="border border-gray-300 p-1.5 text-center">{t.is_loaded_trip ? '✓' : '—'}</td>
                        <td className="border border-gray-300 p-1.5 text-center">{t.is_empty_trip ? '✓' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {d.hourlyTracking && d.hourlyTracking.length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Hourly Tracking Logs</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[9px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1">Fleet</th>
                      <th className="border border-gray-300 p-1">Driver</th>
                      <th className="border border-gray-300 p-1">Status</th>
                      <th className="border border-gray-300 p-1">Remark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.hourlyTracking.map((h: any, i: number) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1 font-bold">H{h.fleet_no}</td>
                        <td className="border border-gray-300 p-1">{h.driver}</td>
                        <td className="border border-gray-300 p-1">{h.status}</td>
                        <td className="border border-gray-300 p-1">{h.remark || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fuel Shortages Report */}
      {report.report_type === 'fuel_shortages' && d && (
        <div className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black">{d.fuelLogs?.length || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Total Fuel Logs</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black">{Number(d.totalLitres || 0).toFixed(0)}L</div>
              <div className="text-[10px] text-gray-500 font-medium">Total Litres Added</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black text-amber-600">{d.shortageCount || d.shortages?.length || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Shortages Reported</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black text-emerald-600">
                {(d.fuelLogs?.length || 0) > 0
                  ? (((d.fuelLogs?.length || 0) - (d.shortageCount || d.shortages?.length || 0)) / (d.fuelLogs?.length || 1) * 100).toFixed(0)
                  : 0}%
              </div>
              <div className="text-[10px] text-gray-500 font-medium">Clean Refuels</div>
            </div>
          </div>
          {d.fuelLogs && d.fuelLogs.length > 0 && (
            <div className="overflow-x-auto">
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Fuel Log Records</h2>
              <table className="w-full border-collapse text-[10px]">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border border-gray-300 p-1.5 text-left">Date</th>
                    <th className="border border-gray-300 p-1.5 text-left">Vehicle</th>
                    <th className="border border-gray-300 p-1.5 text-left">Driver</th>
                    <th className="border border-gray-300 p-1.5 text-left">Location</th>
                    <th className="border border-gray-300 p-1.5 text-right">Litres</th>
                    <th className="border border-gray-300 p-1.5 text-right">Before</th>
                    <th className="border border-gray-300 p-1.5 text-right">After</th>
                    <th className="border border-gray-300 p-1.5 text-left">Shortage</th>
                  </tr>
                </thead>
                <tbody>
                  {d.fuelLogs.map((f: any, i: number) => (
                    <tr key={f.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="border border-gray-300 p-1.5 font-mono">{f.date}</td>
                      <td className="border border-gray-300 p-1.5 font-bold">{f.vehicle_id}</td>
                      <td className="border border-gray-300 p-1.5">{f.driver_name}</td>
                      <td className="border border-gray-300 p-1.5">{f.location || '—'}</td>
                      <td className="border border-gray-300 p-1.5 text-right font-mono">{f.litres_added}L</td>
                      <td className="border border-gray-300 p-1.5 text-right font-mono">{f.fuel_level_before}%</td>
                      <td className="border border-gray-300 p-1.5 text-right font-mono">{f.fuel_level_after}%</td>
                      <td className="border border-gray-300 p-1.5">{f.reason_for_shortage || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Weekly Summary Report */}
      {report.report_type === 'weekly_summary' && d && (
        <div className="space-y-6">
          {d.vehicleSummary && (
            <div className="max-w-[300px]">
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Vehicle Summary</h2>
              <table className="w-full border-collapse border border-gray-300 text-xs">
                <thead>
                  <tr className="bg-[#4a7c2c] text-white">
                    <th className="border border-gray-300 p-2 text-left uppercase">Status</th>
                    <th className="border border-gray-300 p-2 text-right uppercase">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(d.vehicleSummary).map(([key, val]) => (
                    <tr key={key} className="border-t border-gray-200">
                      <td className="p-2 font-bold capitalize">{key.replace(/_/g, ' ')}</td>
                      <td className="p-2 text-right font-mono">{String(val)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {d.driverScores && Object.keys(d.driverScores).length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Driver Scores (1+1 System)</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1.5 text-left">Driver</th>
                      <th className="border border-gray-300 p-1.5 text-center">Total</th>
                      <th className="border border-gray-300 p-1.5 text-center">Loaded</th>
                      <th className="border border-gray-300 p-1.5 text-center">Empty</th>
                      <th className="border border-gray-300 p-1.5 text-center">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.values(d.driverScores).map((g: any, i: number) => (
                      <tr key={g.name || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1.5 font-bold">{g.name}</td>
                        <td className="border border-gray-300 p-1.5 text-center font-mono">{g.total}</td>
                        <td className="border border-gray-300 p-1.5 text-center font-mono text-emerald-700">{g.loaded}</td>
                        <td className="border border-gray-300 p-1.5 text-center font-mono text-amber-700">{g.empty}</td>
                        <td className="border border-gray-300 p-1.5 text-center font-mono font-black text-lg">
                          {(g.loaded || 0) + (g.empty || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {d.trips && d.trips.length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Trips</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1.5 text-left">Time</th>
                      <th className="border border-gray-300 p-1.5 text-left">Truck</th>
                      <th className="border border-gray-300 p-1.5 text-left">Driver</th>
                      <th className="border border-gray-300 p-1.5 text-left">Route</th>
                      <th className="border border-gray-300 p-1.5 text-center">Loaded</th>
                      <th className="border border-gray-300 p-1.5 text-center">Empty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(d.trips || []).slice(0, 50).map((t: any, i: number) => (
                      <tr key={t.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1.5 font-mono">{new Date(t.start_time).toLocaleString('en-GB')}</td>
                        <td className="border border-gray-300 p-1.5 font-bold">{t.truck_id}</td>
                        <td className="border border-gray-300 p-1.5">{t.profiles?.full_name || 'Unknown'}</td>
                        <td className="border border-gray-300 p-1.5">{[t.route_origin, t.route_destination].filter(Boolean).join(' → ') || '—'}</td>
                        <td className="border border-gray-300 p-1.5 text-center">{t.is_loaded_trip ? '✓' : '—'}</td>
                        <td className="border border-gray-300 p-1.5 text-center">{t.is_empty_trip ? '✓' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Maintenance Report */}
      {report.report_type === 'maintenance' && d && (
        <div className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black">{d.critical || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Critical</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black">{d.major || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Major</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black">{d.minor || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Minor</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="text-2xl font-black text-red-600">{d.vehiclesDueService?.length || 0}</div>
              <div className="text-[10px] text-gray-500 font-medium">Due Service</div>
            </div>
          </div>
          {d.workshopLogs && d.workshopLogs.length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Workshop Logs</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1.5 text-left">Date</th>
                      <th className="border border-gray-300 p-1.5 text-left">Vehicle</th>
                      <th className="border border-gray-300 p-1.5 text-left">Condition</th>
                      <th className="border border-gray-300 p-1.5 text-left">Description</th>
                      <th className="border border-gray-300 p-1.5 text-center">Resolved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.workshopLogs.map((w: any, i: number) => (
                      <tr key={w.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1.5 font-mono">{new Date(w.date_entered).toLocaleDateString('en-GB')}</td>
                        <td className="border border-gray-300 p-1.5 font-bold">{w.vehicle_id}</td>
                        <td className="border border-gray-300 p-1.5 font-bold">{w.condition}</td>
                        <td className="border border-gray-300 p-1.5">{w.description}</td>
                        <td className="border border-gray-300 p-1.5 text-center">{w.status === 'Resolved' ? '✓' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {d.vehiclesDueService && d.vehiclesDueService.length > 0 && (
            <div>
              <h2 className="text-xs font-black uppercase mb-2 text-gray-600">Vehicles Due for Service</h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[10px]">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 p-1.5 text-left">Vehicle</th>
                      <th className="border border-gray-300 p-1.5 text-left">Last Maintenance</th>
                      <th className="border border-gray-300 p-1.5 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.vehiclesDueService.map((v: any, i: number) => (
                      <tr key={v.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="border border-gray-300 p-1.5 font-bold">{v.id}</td>
                        <td className="border border-gray-300 p-1.5 font-mono">{v.last_maintenance}</td>
                        <td className="border border-gray-300 p-1.5">{v.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Fleet Report */}
      {(report.report_type === 'live_fleet' || isLiveFleet) && d && (
        <div className="space-y-8">
          {d.stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
              {Object.entries(d.stats).map(([key, val]) => (
                <div key={key} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="text-lg font-black">{String(val)}</div>
                  <div className="text-[9px] text-gray-500 font-medium uppercase">{key.replace(/([A-Z])/g, ' $1').trim()}</div>
                </div>
              ))}
            </div>
          )}

          {d.groups && d.groups.map((group: any, idx: number) => {
            const isEnrouteToYard = group.originalStatus === 'Enroute to Yard' || group.status === 'ENROUTE TO YARD';
            return (
              <div key={group.status || idx} className="space-y-2">
                <div className="flex items-center justify-between bg-[#4a7c2c] text-white px-3 py-2 border border-[#3d6624] rounded-t-lg">
                  <span className="text-xs font-black tracking-wider uppercase">{group.status}</span>
                  <span className="text-xs font-bold">{group.vehicles?.length || group.count || 0} TRUCKS</span>
                </div>
                <div className="overflow-x-auto border border-t-0 border-gray-300 rounded-b-lg">
                  <table className="w-full border-collapse text-[10px]">
                    <thead className="bg-gray-100 text-gray-600 uppercase font-bold text-[9px]">
                      <tr>
                        <th className="border-b border-gray-300 p-2 text-center w-8">#</th>
                        <th className="border-b border-gray-300 p-2 text-left">Fleet</th>
                        <th className="border-b border-gray-300 p-2 text-left">Driver</th>
                        <th className="border-b border-gray-300 p-2 text-left">Location</th>
                        <th className="border-b border-gray-300 p-2 text-left">Expected (ETA)</th>
                        {!isEnrouteToYard && <th className="border-b border-gray-300 p-2 text-left">Offload Point</th>}
                        <th className="border-b border-gray-300 p-2 text-left">Chief Comment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {(group.vehicles || []).map((v: any, i: number) => (
                        <tr key={v.id || i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                          <td className="p-2 text-center text-gray-400 font-mono">{i + 1}</td>
                          <td className="p-2 font-bold text-black font-mono">{v.id}</td>
                          <td className="p-2 text-gray-800">{v.driver}</td>
                          <td className="p-2 text-gray-800 font-medium">{v.location}</td>
                          <td className="p-2 text-gray-600 font-mono">{v.eta || 'N/A'}</td>
                          {!isEnrouteToYard && <td className="p-2 text-gray-800">{v.offloadPoint || 'None'}</td>}
                          <td className="p-2 text-gray-800">{v.comment}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div className="mt-12 pt-8 border-t border-gray-100 text-[8px] text-gray-400 italic flex justify-between">
        <p>CONFIDENTIAL • KINETIC LABS INTERNAL ONLY</p>
        <p>Page 1 of 1</p>
      </div>
    </div>
  );
}
