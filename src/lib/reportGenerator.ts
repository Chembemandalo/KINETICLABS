import { supabase } from './supabase';
import { getWeekRange } from './scoring';

export type ReportType = 'trucking' | 'maintenance' | 'fuel_shortages' | 'weekly_summary';

export interface GenerateResult {
  success: boolean;
  report_id?: string;
  error?: string;
}

function getTodayStr(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function latestHourValue(obj: Record<string, string> | null | undefined): string {
  if (!obj) return '';
  const keys = Object.keys(obj).sort((a, b) => {
    const [aH, aM] = a.split(':').map(Number);
    const [bH, bM] = b.split(':').map(Number);
    return (aH * 60 + aM) - (bH * 60 + bM);
  });
  return keys.length > 0 ? obj[keys[keys.length - 1]] : '';
}

export async function generateTruckingReport(periodStart: string, periodEnd: string): Promise<GenerateResult> {
  try {
    const { data: vehicles } = await supabase.from('vehicles').select('*');
    if (!vehicles) throw new Error('No vehicles data');

    const summary = {
      total: vehicles.length,
      offloaded: vehicles.filter((v: any) => v.status === 'Offloaded').length,
      enroute_yard: vehicles.filter((v: any) => v.status === 'Enroute to Yard').length,
      enroute_mine: vehicles.filter((v: any) => v.status === 'Enroute to Mine').length,
      in_yard: vehicles.filter((v: any) => v.status === 'In the Yard').length,
      breakdown: vehicles.filter((v: any) => v.status === 'Breakdown').length,
      workshop: vehicles.filter((v: any) => v.status === 'Workshop').length,
      out_of_fuel: vehicles.filter((v: any) => v.status === 'Out of Fuel').length,
    };

    const { data: trips, error: tripsError } = await supabase
      .from('trips')
      .select('*, profiles!trips_driver_id_fkey(full_name)')
      .gte('start_time', periodStart)
      .lte('start_time', periodEnd);

    if (tripsError) throw tripsError;

    const tripCount = trips?.length || 0;
    const loadedTrips = trips?.filter((t: any) => t.is_loaded_trip).length || 0;
    const emptyTrips = trips?.filter((t: any) => t.is_empty_trip).length || 0;

    const { data: hourlyTracking } = await supabase
      .from('hourly_tracking')
      .select('*')
      .order('fleet_no', { ascending: true });

    const reportData = { 
      summary, 
      trips: trips || [], 
      tripCount, 
      loadedTrips, 
      emptyTrips,
      hourlyTracking: hourlyTracking || []
    };

    const { data: inserted, error: insertError } = await supabase.from('reports').insert({
      report_type: 'trucking',
      period_start: periodStart,
      period_end: periodEnd,
      status: 'ACTIVE',
      data: reportData,
    }).select('id').single();

    if (insertError) throw insertError;
    return { success: true, report_id: inserted.id };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateMaintenanceReport(periodStart: string, periodEnd: string): Promise<GenerateResult> {
  try {
    const { data: workshopLogs } = await supabase
      .from('workshop_logs')
      .select('*')
      .gte('date_entered', periodStart)
      .lte('date_entered', periodEnd);

    const { data: vehicles } = await supabase.from('vehicles').select('id, last_maintenance, status');

    const critical = workshopLogs?.filter((w: any) => w.condition === 'Critical').length || 0;
    const major = workshopLogs?.filter((w: any) => w.condition === 'Major Breakdown').length || 0;
    const minor = workshopLogs?.filter((w: any) => w.condition === 'Minor').length || 0;

    const vehiclesDueService = vehicles?.filter((v: any) => {
      if (!v.last_maintenance) return false;
      const maintDate = new Date(v.last_maintenance);
      const monthsSince = (Date.now() - maintDate.getTime()) / (1000 * 60 * 60 * 24 * 30);
      return monthsSince > 2;
    }) || [];

    const reportData = { workshopLogs: workshopLogs || [], critical, major, minor, vehiclesDueService };

    const { data: inserted, error: insertError } = await supabase.from('reports').insert({
      report_type: 'maintenance',
      period_start: periodStart,
      period_end: periodEnd,
      status: 'ACTIVE',
      data: reportData,
    }).select('id').single();

    if (insertError) throw insertError;
    return { success: true, report_id: inserted.id };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateFuelShortageReport(periodStart: string, periodEnd: string): Promise<GenerateResult> {
  try {
    const { data: fuelLogs } = await supabase
      .from('fuel_logs')
      .select('*')
      .gte('date', periodStart)
      .lte('date', periodEnd);

    const shortages = fuelLogs?.filter((f: any) => f.reason_for_shortage) || [];
    const totalLitres = fuelLogs?.reduce((s: number, f: any) => s + Number(f.litres_added || 0), 0) || 0;

    const reportData = { fuelLogs: fuelLogs || [], shortages, totalLitres, shortageCount: shortages.length };

    const { data: inserted, error: insertError } = await supabase.from('reports').insert({
      report_type: 'fuel_shortages',
      period_start: periodStart,
      period_end: periodEnd,
      status: 'ACTIVE',
      data: reportData,
    }).select('id').single();

    if (insertError) throw insertError;
    return { success: true, report_id: inserted.id };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateWeeklySummary(periodStart: string, periodEnd: string): Promise<GenerateResult> {
  try {
    const { data: trips } = await supabase
      .from('trips')
      .select('*, profiles!trips_driver_id_fkey(full_name)')
      .gte('start_time', periodStart)
      .lte('start_time', periodEnd);

    const { data: vehicles } = await supabase.from('vehicles').select('*');

    const driverScores: Record<string, { name: string; total: number; loaded: number; empty: number }> = {};
    for (const trip of trips || []) {
      const id = trip.driver_id || 'unknown';
      if (!driverScores[id]) {
        driverScores[id] = { name: trip.profiles?.full_name || 'Unknown', total: 0, loaded: 0, empty: 0 };
      }
      driverScores[id].total++;
      if (trip.is_loaded_trip) driverScores[id].loaded++;
      if (trip.is_empty_trip) driverScores[id].empty++;
    }

    const reportData = {
      trips: trips || [],
      driverScores,
      vehicleSummary: {
        total: vehicles?.length || 0,
        offloaded: vehicles?.filter((v: any) => v.status === 'Offloaded').length || 0,
        enroute: vehicles?.filter((v: any) => v.status?.includes('Enroute')).length || 0,
        in_yard: vehicles?.filter((v: any) => v.status === 'In the Yard').length || 0,
        breakdown: vehicles?.filter((v: any) => v.status === 'Breakdown').length || 0,
        out_of_fuel: vehicles?.filter((v: any) => v.status === 'Out of Fuel').length || 0,
      }
    };

    const { data: inserted, error: insertError } = await supabase.from('reports').insert({
      report_type: 'weekly_summary',
      period_start: periodStart,
      period_end: periodEnd,
      status: 'ACTIVE',
      data: reportData,
    }).select('id').single();

    if (insertError) throw insertError;
    return { success: true, report_id: inserted.id };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateTrackingReport(
  hourlyTrackingData: any[],
  vehiclesData: any[]
): Promise<GenerateResult> {
  try {
    const today = getTodayStr();

    const hourlyByFleet = new Map<string, any>();
    for (const row of hourlyTrackingData || []) {
      hourlyByFleet.set(row.fleetNo || row.fleet_no, row);
    }

    const resolvedVehicles = (vehiclesData || []).map((v: any) => {
      const fleetNo = v.id.replace('H', '');
      const hourly = hourlyByFleet.get(fleetNo);
      return {
        ...v,
        liveStatus: hourly
          ? latestHourValue(hourly.hourlyStatuses || hourly.hourly_statuses) || hourly.status || v.status
          : v.status,
        liveLocation: hourly
          ? latestHourValue(hourly.hours) || v.location || ''
          : v.location || '',
        liveComment: hourly?.remark || v.comment || ''
      };
    });

    const offloaded = resolvedVehicles.filter((v: any) => v.liveStatus === 'Offloaded');
    const enrouteYard = resolvedVehicles.filter((v: any) => v.liveStatus === 'Enroute to Yard');
    const enrouteMine = resolvedVehicles.filter((v: any) => v.liveStatus === 'Enroute to Mine');
    const inYard = resolvedVehicles.filter((v: any) => v.liveStatus === 'In the Yard');
    const breakdowns = resolvedVehicles.filter((v: any) => v.liveStatus === 'Breakdown');
    const workshop = resolvedVehicles.filter((v: any) => v.liveStatus === 'Workshop');
    const outOfFuel = resolvedVehicles.filter((v: any) => v.liveStatus === 'Out of Fuel');

    const summary = {
      total: resolvedVehicles.length,
      offloaded: offloaded.length,
      enroute_yard: enrouteYard.length,
      enroute_mine: enrouteMine.length,
      in_yard: inYard.length,
      breakdown: breakdowns.length,
      workshop: workshop.length,
      out_of_fuel: outOfFuel.length,
    };

    const details = {
      offloadings: offloaded.map((v: any) => ({ fleetNo: v.id, status: v.offload_location || "N/A" })),
      enrouteMine: enrouteMine.map((v: any) => ({ fleetNo: v.id, location: v.liveLocation || "Transit" })),
      enrouteYard: enrouteYard.map((v: any) => ({ fleetNo: v.id, location: v.liveLocation || "Transit" })),
      inYard: inYard.map((v: any) => ({ fleetNo: v.id, status: v.liveComment || v.liveLocation || "N/A" })),
      breakdowns: breakdowns.map((v: any) => ({ fleetNo: v.id, status: v.liveComment || "N/A" })),
      workshop: workshop.map((v: any) => ({ fleetNo: v.id, status: v.liveComment || "N/A" })),
      outOfFuel: outOfFuel.map((v: any) => ({ fleetNo: v.id, status: v.liveComment || v.liveLocation || "N/A" })),
    };

    const reportData = {
      generatedAt: new Date().toISOString(),
      summary,
      details,
      hourlyTracking: hourlyTrackingData || [],
      vehicles: resolvedVehicles,
    };

    const { data: inserted, error: insertError } = await supabase.from('reports').insert({
      report_type: 'trucking',
      period_start: today,
      period_end: today,
      status: 'ACTIVE',
      data: reportData,
    }).select('id').single();

    if (insertError) throw insertError;
    return { success: true, report_id: inserted.id };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateReport(type: ReportType, periodStart?: string, periodEnd?: string): Promise<GenerateResult> {
  const { weekStart, weekEnd } = getWeekRange();
  const start = periodStart || weekStart;
  const end = periodEnd || weekEnd;

  switch (type) {
    case 'trucking': return generateTruckingReport(start, end);
    case 'maintenance': return generateMaintenanceReport(start, end);
    case 'fuel_shortages': return generateFuelShortageReport(start, end);
    case 'weekly_summary': return generateWeeklySummary(start, end);
  }
}

export async function getSavedReports(type?: ReportType) {
  let query = supabase
    .from('reports')
    .select('*')
    .order('generated_at', { ascending: false });

  if (type) query = query.eq('report_type', type);

  const { data, error } = await query.limit(50);
  if (error) throw error;
  return data || [];
}

export async function getReportById(id: string) {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function getReportsByDate(date: string) {
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .lte('period_start', date)
    .gte('period_end', date)
    .order('generated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
