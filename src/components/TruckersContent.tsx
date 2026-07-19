import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { getAvatarUrl } from '../lib/avatar';
import { Loader2, Search, ChevronRight, ChevronLeft, User, Phone, Mail, Building, Shield, Users, Truck, FileText, IdCard, Calendar, BookText, MapPin, Clock } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const TRACKING_HOURS = ['8:00', '9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

function currentHourValue(obj: Record<string, string> | null | undefined): string {
  if (!obj) return '';
  let latestVal = '';
  let maxMinutes = -1;
  for (const [key, value] of Object.entries(obj)) {
    if (!value || typeof value !== 'string' || !value.trim()) continue;
    const parts = key.split(':');
    if (parts.length !== 2) continue;
    const [h, m] = parts.map(Number);
    if (isNaN(h) || isNaN(m)) continue;
    const keyMinutes = h * 60 + m;
    if (keyMinutes > maxMinutes) {
      maxMinutes = keyMinutes;
      latestVal = value;
    }
  }
  return latestVal;
}

function toInputDate(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('/');
  if (parts.length !== 3) return '';
  return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
}

function fromInputDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function todayStr(): string {
  return new Date().toLocaleDateString('en-GB');
}

const statusColors: Record<string, string> = {
  "Delivered": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "Loading": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "In Transit": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Enroute to Mine": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Enroute to Yard": "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  "Loaded": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "In the Yard": "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  "Breakdown": "bg-red-500/10 text-red-400 border-red-500/20",
  "Workshop": "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  "Out of Fuel": "bg-orange-500/10 text-orange-400 border-orange-500/20",
  "Offloaded": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

export function TruckersContent() {
  const authUser = getAuthUser();
  const isAdmin = authUser?.role === 'admin';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrucker, setSelectedTrucker] = useState<any | null>(null);
  const [showTruckingView, setShowTruckingView] = useState(false);
  const [truckingDate, setTruckingDate] = useState(() => todayStr());

  const { data: profiles, isLoading } = useQuery({
    queryKey: ['truckersProfiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('full_name', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { data: drivers } = useQuery({
    queryKey: ['truckersDrivers'],
    queryFn: async () => {
      const { data, error } = await supabase.from('drivers').select('*');
      if (error) throw error;
      return data;
    }
  });

  const { data: fleetAllocs } = useQuery({
    queryKey: ['truckersFleetAllocs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fleet_allocations').select('*');
      if (error) throw error;
      return data;
    }
  });

  const { data: vehicles } = useQuery({
    queryKey: ['truckersVehicles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('*');
      if (error) throw error;
      return data;
    }
  });

  const supervisedVehicleIds = useMemo(() => {
    if (!selectedTrucker || !drivers) return [];
    return drivers
      .filter((d: any) => d.assigned_officer_id === selectedTrucker.id && d.vehicle_id)
      .map((d: any) => d.vehicle_id);
  }, [selectedTrucker, drivers]);

  const { data: hourlyTrackingRows } = useQuery({
    queryKey: ['truckersHourly', supervisedVehicleIds.join(','), truckingDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hourly_tracking')
        .select('*')
        .eq('date', truckingDate)
        .in('fleet_no', supervisedVehicleIds);
      if (error) throw error;
      return data;
    },
    enabled: showTruckingView && supervisedVehicleIds.length > 0
  });

  const assignedVehicles = useMemo(() => {
    if (!supervisedVehicleIds.length || !vehicles) return [];
    return vehicles.filter(v => supervisedVehicleIds.includes(v.id));
  }, [supervisedVehicleIds, vehicles]);

  const liveVehicles = useMemo(() => {
    if (!hourlyTrackingRows || !assignedVehicles.length) return [];
    return assignedVehicles.map((vehicle: any) => {
      const row = hourlyTrackingRows.find((r: any) => r.fleet_no === vehicle.id);
      if (!row) {
        return { ...vehicle, liveStatus: '', liveLocation: '', liveComment: '', liveDate: '' };
      }
      return {
        ...vehicle,
        liveStatus: currentHourValue(row.hourly_statuses || {}),
        liveLocation: currentHourValue(row.hours || {}),
        liveComment: row.status || '',
        liveDate: row.date,
      };
    });
  }, [hourlyTrackingRows, assignedVehicles]);

  const truckerCards = profiles?.filter((p: any) => (p.department === 'Trucking' || p.department === 'Operations') && p.system_role !== 'DRIVER')?.map((p: any) => {
    const supervisedDrivers = drivers?.filter((d: any) => d.assigned_officer_id === p.id) || [];
    const alloc = fleetAllocs?.filter((f: any) => f.profile_id === p.id) || [];
    const allocVehicleIds = alloc.map((a: any) => a.vehicle_id);
    const vehicleCount = allocVehicleIds.length;
    return { ...p, supervisedDrivers, vehicleCount };
  }) || [];

  const filtered = truckerCards.filter((t: any) =>
    t.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.system_role?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base text-text-base overflow-hidden relative">
      <header className="px-6 py-5 border-b border-border-subtle shrink-0 bg-bg-sidebar">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-sm font-medium text-text-muted">
            <span>Kinetic Labs</span>
            <span className="mx-2">/</span>
            <span className="text-text-bright font-bold">TRUCKERS & STAFF</span>
          </div>
          <div className="relative flex items-center w-[250px]">
            <Search size={14} className="absolute left-3 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search trucker name, dept or role..."
              className="w-full bg-bg-surface border border-border-subtle rounded-xl py-2 pl-9 pr-4 text-xs text-text-bright focus:border-border-subtle outline-none"
            />
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        <div className="flex-1 overflow-y-auto p-6 space-y-4 border-r border-border-subtle bg-bg-surface">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-text-bright">Trucking Staff</h2>
            <div className="text-xs font-mono text-text-muted bg-bg-sidebar px-3 py-1 rounded-full border border-border-subtle">
              TOTAL: {truckerCards.length}
            </div>
          </div>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="animate-spin text-text-muted" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-text-muted font-mono text-sm border-2 border-dashed border-border-subtle rounded-2xl">
              No truckers found.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(trucker => (
                <button
                  key={trucker.id}
                  onClick={() => setSelectedTrucker(trucker)}
                  className={cn(
                    "bg-bg-sidebar border border-border-subtle rounded-2xl p-5 hover:border-emerald-500/50 hover:bg-bg-base/40 transition-all text-left group",
                    selectedTrucker?.id === trucker.id ? "border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-500/5" : ""
                  )}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-bg-surface border border-border-subtle flex items-center justify-center overflow-hidden shrink-0">
                        <img src={getAvatarUrl(trucker.full_name, trucker)} alt={trucker.full_name} className="w-10 h-10 object-cover" />
                      </div>
                      <div>
                        <h3 className="font-bold text-text-bright group-hover:text-emerald-500 transition-colors">{trucker.full_name}</h3>
                        <div className="text-[10px] text-text-muted font-mono mt-0.5">{trucker.department}</div>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-text-muted group-hover:text-emerald-500 transition-colors" />
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-text-muted">
                    <span className="flex items-center gap-1"><Shield size={10} /> {trucker.system_role}</span>
                    <span className="flex items-center gap-1"><Users size={10} /> {trucker.supervisedDrivers.length} drivers</span>
                    <span className="flex items-center gap-1"><Truck size={10} /> {trucker.vehicleCount} vehicles</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {selectedTrucker ? (
          <div className="w-full md:w-[350px] lg:w-[450px] bg-bg-surface shrink-0 overflow-y-auto border-l border-border-subtle animate-in slide-in-from-right-4 duration-300 flex flex-col">
            {showTruckingView ? (
              <>
                <div className="p-4 border-b border-border-subtle">
                  <button
                    onClick={() => setShowTruckingView(false)}
                    className="flex items-center gap-2 text-xs text-text-muted hover:text-emerald-400 transition-colors font-bold cursor-pointer"
                  >
                    <ChevronLeft size={14} /> Back to Profile
                  </button>
                </div>

                <div className="p-6 border-b border-border-subtle">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-text-bright flex items-center gap-2"><Truck size={14} className="text-emerald-400" /> Trucking Overview</h3>
                    <div className="flex items-center gap-2">
                      <Calendar size={12} className="text-text-muted" />
                      <input
                        type="text"
                        value={truckingDate}
                        onChange={e => setTruckingDate(e.target.value)}
                        placeholder="dd/mm/yyyy"
                        className="bg-bg-sidebar border border-border-subtle rounded-lg px-2 py-1 text-[11px] text-text-bright font-mono w-[110px] focus:border-emerald-500/50 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-6 flex-1">
                  <div>
                    <h4 className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <MapPin size={12} /> Live Fleet ({liveVehicles.length})
                    </h4>
                    {liveVehicles.length > 0 ? (
                      <div className="space-y-2">
                        {liveVehicles.map((v: any) => {
                          const vehicleStatus = v.liveStatus || v.status || '';
                          const statusColor = statusColors[vehicleStatus] || 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
                          return (
                            <div key={v.id} className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-mono font-bold bg-bg-base text-text-bright border border-border-subtle px-2 py-0.5 rounded-full">{v.id}</span>
                                {vehicleStatus && (
                                  <span className={`text-[9px] font-bold uppercase border px-2 py-0.5 rounded-full ${statusColor}`}>
                                    {vehicleStatus}
                                  </span>
                                )}
                              </div>
                              {v.liveLocation && (
                                <div className="flex items-center gap-1.5 mt-2">
                                  <MapPin size={10} className="text-emerald-400 shrink-0" />
                                  <span className="text-[10px] text-emerald-400 truncate">{v.liveLocation}</span>
                                </div>
                              )}
                              {v.liveComment && (
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="text-[10px] text-text-muted truncate">{v.liveComment}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-bg-sidebar border border-dashed border-border-subtle p-4 rounded-xl text-center">
                        <p className="text-xs text-text-muted">No vehicles assigned or no data for this date.</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Clock size={12} /> Hourly Tracking — {truckingDate}
                    </h4>
                    {liveVehicles.length > 0 ? (
                      <div className="overflow-x-auto border border-border-subtle rounded-xl">
                        <table className="w-full text-[10px]">
                          <thead>
                            <tr className="border-b border-border-subtle">
                              <th className="text-left p-2 text-text-muted font-bold bg-bg-sidebar sticky left-0 z-10 min-w-[70px]">Vehicle</th>
                              {TRACKING_HOURS.map(h => (
                                <th key={h} className="text-center p-2 text-text-muted font-bold bg-bg-sidebar min-w-[70px]">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {liveVehicles.map((v: any) => {
                              const row = hourlyTrackingRows?.find((r: any) => r.fleet_no === v.id);
                              return (
                                <tr key={v.id} className="border-b border-border-subtle last:border-0">
                                  <td className="p-2 font-mono font-bold text-text-bright bg-bg-sidebar sticky left-0 z-10 text-[9px]">{v.id}</td>
                                  {TRACKING_HOURS.map(h => {
                                    const val = row?.hours?.[h] || '';
                                    const hasVal = val && val.trim() !== '';
                                    return (
                                      <td key={h} className={cn(
                                        "text-center p-2 border-l border-border-subtle",
                                        hasVal ? "bg-emerald-500/5 text-emerald-400" : "text-text-muted/30"
                                      )}>
                                        {hasVal ? val : '—'}
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="bg-bg-sidebar border border-dashed border-border-subtle p-4 rounded-xl text-center">
                        <p className="text-xs text-text-muted">No hourly data available.</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-8 border-b border-border-subtle flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-full bg-bg-surface border-4 border-bg-base shadow-2xl flex items-center justify-center overflow-hidden mb-4 relative">
                    <img src={getAvatarUrl(selectedTrucker.full_name, selectedTrucker)} alt={selectedTrucker.full_name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 ring-1 ring-inset ring-border-subtle rounded-full" />
                  </div>
                  <h2 className="text-xl font-bold text-text-bright">{selectedTrucker.full_name}</h2>
                  <div className="flex items-center justify-center gap-3 mt-2 text-xs text-text-muted font-mono">
                    <span className="flex items-center gap-1"><Building size={12} /> {selectedTrucker.department}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Shield size={12} /> {selectedTrucker.system_role}</span>
                  </div>
                  <div className="mt-4 px-3 py-1 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full text-[10px] uppercase tracking-widest font-bold">
                    {selectedTrucker.status || 'ACTIVE'}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => { setShowTruckingView(true); setTruckingDate(todayStr()); }}
                      className="mt-4 bg-blue-600/20 text-blue-400 border border-blue-500/30 px-4 py-2 rounded-xl text-[10px] font-bold flex items-center gap-2 hover:bg-blue-600/30 transition-all cursor-pointer"
                    >
                      <Truck size={14} /> Trucking
                    </button>
                  )}
                </div>

                <div className="p-6 space-y-6 flex-1">
                  <div>
                    <h3 className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <User size={12} /> Contact Details
                    </h3>
                    <div className="space-y-3">
                      {selectedTrucker.contact_phone && (
                        <div className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl flex items-center gap-3">
                          <Phone size={14} className="text-text-muted" />
                          <span className="text-sm text-text-base font-mono">{selectedTrucker.contact_phone}</span>
                        </div>
                      )}
                      {selectedTrucker.contact_email && (
                        <div className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl flex items-center gap-3">
                          <Mail size={14} className="text-text-muted" />
                          <span className="text-sm text-text-base">{selectedTrucker.contact_email}</span>
                        </div>
                      )}
                      {selectedTrucker.nrc && (
                        <div className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl flex items-center gap-3">
                          <span className="text-[10px] text-text-muted font-bold uppercase tracking-wider">NRC</span>
                          <span className="text-sm text-text-base font-mono">{selectedTrucker.nrc}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] text-text-muted uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Users size={12} /> Supervised Drivers ({selectedTrucker.supervisedDrivers.length})
                    </h3>
                    {selectedTrucker.supervisedDrivers.length > 0 ? (
                      <div className="space-y-2">
                        {selectedTrucker.supervisedDrivers.map((d: any) => (
                          <div key={d.id} className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <div>
                                  <div className="text-sm font-bold text-text-bright">{d.full_name}</div>
                                  <div className="text-[10px] text-text-muted font-mono">{d.phone || 'No phone'}</div>
                                </div>
                              </div>
                              {d.vehicle_id ? (
                                <span className="text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">{d.vehicle_id}</span>
                              ) : (
                                <span className="text-[9px] text-red-400/60 italic font-bold uppercase">NO VEHICLE</span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                              {d.nrc && <div className="flex items-center gap-1 text-text-muted"><FileText size={9} /> <span className="font-mono">{d.nrc}</span></div>}
                              {d.horse_no && <div className="flex items-center gap-1 text-text-muted"><Truck size={9} /> <span className="font-mono">{d.horse_no}</span></div>}
                              {d.chassis_number && <div className="flex items-center gap-1 text-text-muted"><IdCard size={9} /> Chassis: {d.chassis_number}</div>}
                              {d.license_number && <div className="flex items-center gap-1 text-text-muted"><BookText size={9} /> Lic: {d.license_number}</div>}
                              {d.license_expiry && <div className="flex items-center gap-1 text-text-muted"><Calendar size={9} /> Exp: {d.license_expiry}</div>}
                              {d.psv_expiry && <div className="flex items-center gap-1 text-text-muted"><Calendar size={9} /> PSV: {d.psv_expiry}</div>}
                              {d.passport_expiry && <div className="flex items-center gap-1 text-text-muted"><Calendar size={9} /> PP: {d.passport_expiry}</div>}
                              {d.toll_card && <div className="flex items-center gap-1 text-text-muted"><IdCard size={9} /> Toll: {d.toll_card}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-bg-sidebar border border-dashed border-border-subtle p-4 rounded-xl text-center">
                        <p className="text-xs text-text-muted">No drivers assigned.</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="hidden lg:flex w-full md:w-[350px] lg:w-[450px] bg-bg-sidebar shrink-0 items-center justify-center border-l border-border-subtle">
            <div className="text-center space-y-4 opacity-50">
              <div className="w-20 h-20 bg-bg-surface rounded-full border border-border-subtle flex items-center justify-center mx-auto text-text-muted">
                <User size={32} />
              </div>
              <div>
                <h3 className="font-bold text-text-bright mb-1">No Profile Selected</h3>
                <p className="text-xs text-text-muted max-w-[200px] mx-auto">Click on a trucker card to view their details, supervised drivers, and fleet assignments.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
