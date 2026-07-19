import React, { useState, FormEvent, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getWeekRange } from '../lib/scoring';

import { getAuthUser } from '../lib/auth';

import { Loader2, Search, UserPlus, Upload, LinkIcon, Edit2, Trash2, X, Phone, User, Trophy, Target, TrendingUp, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function DriversContent() {
  const queryClient = useQueryClient();
  const authUser = getAuthUser();
  const isAdmin = authUser?.role === 'admin';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    full_name: '', nrc: '', phone: '', assigned_officer_id: '', vehicle_id: ''
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ ok: number; fail: number; errors: string[] } | null>(null);
  const [showAttendanceRegister, setShowAttendanceRegister] = useState(false);
  const [linkFilter, setLinkFilter] = useState<'all' | 'linked' | 'unlinked'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'name-asc' | 'name-desc' | 'assigned-asc' | 'assigned-desc'>('default');
  const [bulkSelectedDrivers, setBulkSelectedDrivers] = useState<Set<string>>(new Set());
  const [bulkSupervisorId, setBulkSupervisorId] = useState('');

  const { data: drivers, isLoading } = useQuery({
    queryKey: ['driversData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('drivers').select('*').order('full_name', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { data: profiles } = useQuery({
    queryKey: ['profilesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*');
      if (error) throw error;
      return data;
    }
  });

  const { data: vehicles } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('*').order('id', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { weekStart, weekEnd } = getWeekRange();

  const { data: scores } = useQuery({
    queryKey: ['driverScores', weekStart, weekEnd],
    queryFn: async () => {
      const tripProfiles = profiles?.filter((p: any) =>
        p.system_role === 'DRIVER'
      ) || [];

      const results: any[] = [];
      for (const profile of tripProfiles) {
        const { data: trips } = await supabase
          .from('trips')
          .select('is_empty_trip, is_loaded_trip, total_score')
          .eq('driver_id', profile.id)
          .gte('start_time', weekStart)
          .lte('start_time', weekEnd);

        const totalTrips = trips?.length ?? 0;
        const loadedTrips = trips?.filter((t: any) => t.is_loaded_trip).length ?? 0;
        const emptyTrips = trips?.filter((t: any) => t.is_empty_trip).length ?? 0;
        const totalScore = trips?.reduce((sum: number, t: any) => sum + (t.total_score || 0), 0) ?? 0;

        const { data: target } = await supabase
          .from('driver_targets')
          .select('*')
          .eq('profile_id', profile.id)
          .order('effective_from', { ascending: false })
          .limit(1)
          .maybeSingle();

        const driverMatch = drivers?.find((d: any) => d.assigned_officer_id === profile.id || d.full_name === profile.full_name);

        results.push({
          profile_id: profile.id,
          full_name: profile.full_name,
          total_trips: totalTrips,
          loaded_trips: loadedTrips,
          empty_trips: emptyTrips,
          total_score: totalScore,
          target: target || null,
          vehicle_id: driverMatch?.vehicle_id || null,
          system_role: profile.system_role,
        });
      }

      results.sort((a, b) => b.total_score - a.total_score);
      return results;
    },
    enabled: !!profiles,
  });

  // Attendance register: monthly cycle 26th → 26th
  const attendanceRange = useMemo(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    let start: Date, end: Date;
    if (today.getDate() >= 26) {
      start = new Date(y, m, 26);
      end = new Date(y, m + 1, 26);
    } else {
      start = new Date(y, m - 1, 26);
      end = new Date(y, m, 26);
    }
    const days: Date[] = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return { start, end, days };
  }, []);

  const formatDateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const { data: attendance } = useQuery({
    queryKey: ['driverAttendance', formatDateKey(attendanceRange.start), formatDateKey(attendanceRange.end)],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('driver_attendance')
        .select('*')
        .gte('date', formatDateKey(attendanceRange.start))
        .lte('date', formatDateKey(attendanceRange.end));
      if (error) throw error;
      return data || [];
    }
  });

  const attendanceMap = new Map<string, boolean>();
  attendance?.forEach((a: any) => {
    attendanceMap.set(`${a.driver_id}-${a.date}`, a.is_present);
  });

  const toggleAttendanceMutation = useMutation({
    mutationFn: async ({ driverId, date, isPresent }: { driverId: string; date: string; isPresent: boolean }) => {
      const { error } = await supabase.from('driver_attendance').upsert({
        driver_id: driverId,
        date,
        is_present: isPresent,
      }, { onConflict: 'driver_id, date' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driverAttendance'] });
    }
  });

  const openCreateModal = () => {
    setEditingDriver(null);
    setFormData({ full_name: '', nrc: '', phone: '', assigned_officer_id: '', vehicle_id: '' });
    setShowModal(true);
  };

  const openEditModal = (drv: any) => {
    setEditingDriver(drv);
    setFormData({
      full_name: drv.full_name || '',
      nrc: drv.nrc || '',
      phone: drv.phone || '',
      assigned_officer_id: drv.assigned_officer_id || '',
      vehicle_id: drv.vehicle_id || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim()) {
      alert('Driver name is required.');
      return;
    }
    try {
      const payload: any = {
        full_name: formData.full_name,
        nrc: formData.nrc,
        phone: formData.phone,
        assigned_officer_id: formData.assigned_officer_id || null,
        vehicle_id: formData.vehicle_id || null
      };
      if (editingDriver?.id) payload.id = editingDriver.id;

      if (payload.id) {
        await supabase.from('drivers').update(payload).eq('id', payload.id);
      } else {
        await supabase.from('drivers').insert([payload]);
      }

      if (formData.vehicle_id) {
        await supabase.from('vehicles').update({
          driver: formData.full_name,
          driver_phone: formData.phone,
          driver_nrc: formData.nrc
        }).eq('id', formData.vehicle_id);
      }

      setShowModal(false);
      setEditingDriver(null);
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
    } catch (err: any) {
      alert(`Error saving driver: ${err.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this driver?')) return;
    try {
      await supabase.from('drivers').delete().eq('id', id);
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const toggleBulkDriver = (id: string) => {
    setBulkSelectedDrivers(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAllBulkDrivers = () => {
    const visible = filtered?.map((d: any) => d.id) || [];
    if (bulkSelectedDrivers.size === visible.length) {
      setBulkSelectedDrivers(new Set());
    } else {
      setBulkSelectedDrivers(new Set(visible));
    }
  };

  const handleBulkAssignSupervisor = async () => {
    if (!bulkSupervisorId || bulkSelectedDrivers.size === 0) return;
    try {
      for (const driverId of bulkSelectedDrivers) {
        await supabase.from('drivers').update({ assigned_officer_id: bulkSupervisorId }).eq('id', driverId);
      }
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
      setBulkSelectedDrivers(new Set());
      setBulkSupervisorId('');
      alert(`Assigned ${bulkSelectedDrivers.size} driver${bulkSelectedDrivers.size > 1 ? 's' : ''} to supervisor.`);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const raw: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      if (raw.length < 2) throw new Error('File has no data rows (need header + at least 1 row)');

      const headers: string[] = raw[0].map((h: any) => String(h ?? '').trim().toUpperCase());
      const dataRows = raw.slice(1);

      const dbColMap: Record<string, string> = {
        'DRIVER NAME': 'full_name',
        'PHONE NUMBER': 'phone',
        'NRC': 'nrc',
        'HORSE NO.': 'horse_no',
        'CHASSIS NUMBER': 'chassis_number',
        'TRAILER NO.': 'trailer_no',
        'FLEET': 'fleet',
        'NAME': 'emergency_contact',
        'EMERGENCY NUMBER': 'emergency_phone',
        'BELLY TANK': 'belly_tank',
        'PASSPORT #': 'passport_number',
        'PASSPORT ISSUE': 'passport_issue',
        'PASSPORT EXPIRY DATE': 'passport_expiry',
        'DRIVERS LICENSE NO': 'license_number',
        'LICENSE CLASS': 'license_class',
        'DRIVERS LICENSE EXPIRY': 'license_expiry',
        'PSV CATEGORY': 'psv_category',
        'PSV EXPIRY': 'psv_expiry',
        'TOLL CARD': 'toll_card',
        'REMARKS': 'remarks',
      };

      // Build index-to-dbcol mapping (handles duplicate headers by suffix counter)
      const colIdx: { idx: number; dbCol: string }[] = [];
      const seen: Record<string, number> = {};
      for (let c = 0; c < headers.length; c++) {
        const h = headers[c];
        const dbCol = dbColMap[h];
        if (!dbCol) continue;
        if (dbCol === 'chassis_number') {
          seen[dbCol] = (seen[dbCol] || 0) + 1;
          colIdx.push({ idx: c, dbCol: seen[dbCol] === 1 ? 'chassis_number' : 'trailer_chassis' });
        } else {
          colIdx.push({ idx: c, dbCol });
        }
      }

      let ok = 0;
      let fail = 0;
      const errs: string[] = [];
      const mappedList: any[] = [];
      const rowNumMap: Record<string, number> = {};

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        if (!row || row.length === 0) continue;
        const mapped: Record<string, any> = {};

        for (const { idx, dbCol } of colIdx) {
          const val = row[idx];
          if (val !== undefined && val !== null && val !== '') {
            mapped[dbCol] = String(val).trim();
          }
        }

        const rowNum = i + 2;
        if (!mapped.full_name) {
          fail++;
          errs.push(`Row ${rowNum}: missing DRIVER NAME`);
          continue;
        }

        mappedList.push(mapped);
        rowNumMap[mapped.full_name.toLowerCase()] = rowNum;
      }

      if (mappedList.length > 0) {
        const { data: resData, error: rpcError } = await supabase.rpc('import_drivers_bulk', { p_drivers: mappedList });
        if (rpcError) {
          fail += mappedList.length;
          errs.push(`Bulk import failed: ${rpcError.message}`);
        } else if (resData) {
          for (const item of resData) {
            if (item.status === 'imported') {
              ok++;
            } else {
              fail++;
              const rowNum = rowNumMap[item.imported_row.toLowerCase()] || 'Unknown';
              errs.push(`Row ${rowNum} ("${item.imported_row}"): ${item.status}`);
            }
          }
        }
      }

      setImportResult({ ok, fail, errors: errs });
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
    } catch (err: any) {
      setImportResult({ ok: 0, fail: 0, errors: [err.message || 'Failed to parse file'] });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filtered = drivers
    ?.filter((d: any) => {
      if (linkFilter === 'linked' && !d.vehicle_id) return false;
      if (linkFilter === 'unlinked' && d.vehicle_id) return false;
      if (searchQuery &&
        !d.full_name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !d.phone?.includes(searchQuery) &&
        !d.nrc?.includes(searchQuery)) return false;
      return true;
    })
    .sort((a: any, b: any) => {
      if (sortBy === 'name-asc') return a.full_name.localeCompare(b.full_name);
      if (sortBy === 'name-desc') return b.full_name.localeCompare(a.full_name);
      if (sortBy === 'assigned-asc') return (b.vehicle_id ? 1 : 0) - (a.vehicle_id ? 1 : 0);
      if (sortBy === 'assigned-desc') return (a.vehicle_id ? 1 : 0) - (b.vehicle_id ? 1 : 0);
      return 0;
    });

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 border-b border-border-subtle bg-bg-sidebar shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-sm font-medium text-text-muted">
            <span>Kinetic Labs</span>
            <span className="mx-2">/</span>
            <span className="text-text-bright">Drivers</span>
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileImport} className="hidden" />
            <button onClick={() => setShowAttendanceRegister(true)} className="bg-amber-600/20 text-amber-400 border border-amber-500/30 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-amber-600/30 transition-all cursor-pointer">
              <CheckCircle size={16} /> REGISTER
            </button>
            <button onClick={() => fileInputRef.current?.click()} disabled={importing} className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-emerald-600/30 transition-all cursor-pointer disabled:opacity-50">
              {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {importing ? 'Importing...' : 'Import Excel'}
            </button>
            <button onClick={openCreateModal} className="bg-text-bright text-bg-base px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer">
              <UserPlus size={16} /> Register Driver
            </button>
          </div>
        </div>
      </header>

      {/* Import Result Toast */}
      {importResult && (
        <div className="mx-6 mt-4 p-4 rounded-2xl border text-xs font-sans"
          style={{
            background: importResult.fail === 0 ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
            borderColor: importResult.fail === 0 ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
            color: importResult.fail === 0 ? '#34d399' : '#f87171'
          }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {importResult.fail === 0 ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
              <span className="font-bold">
                Imported {importResult.ok} driver{importResult.ok !== 1 ? 's' : ''}
                {importResult.fail > 0 && `, ${importResult.fail} failed`}
              </span>
            </div>
            <button onClick={() => setImportResult(null)} className="hover:opacity-70"><X size={16} /></button>
          </div>
          {importResult.errors.length > 0 && (
            <div className="mt-2 max-h-32 overflow-y-auto space-y-0.5">
              {importResult.errors.slice(0, 10).map((e, i) => (
                <p key={i} className="text-[10px] opacity-80">{e}</p>
              ))}
              {importResult.errors.length > 10 && <p className="text-[10px] opacity-50">...and {importResult.errors.length - 10} more</p>}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">

        {/* SCORING LEADERBOARD */}
        <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-2xl">
          <div className="p-5 border-b border-border-subtle flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Trophy size={18} className="text-amber-400" />
              <div>
                <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Weekly Scoring Leaderboard</h3>
                <p className="text-xs text-text-muted mt-0.5">1+1 scoring: Base trip (1 pt) + Loaded trip (1 pt)</p>
              </div>
            </div>
            <span className="text-[10px] text-text-muted font-mono">
              {new Date(weekStart).toLocaleDateString()} – {new Date(weekEnd).toLocaleDateString()}
            </span>
          </div>

          {!scores || scores.length === 0 ? (
            <div className="p-12 text-center text-text-muted font-mono text-xs">
              {!profiles ? <Loader2 className="animate-spin inline mr-2" /> : 'No trip data for this week.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle">
                  <tr>
                    <th className="p-4 font-normal w-10">#</th>
                    <th className="p-4 font-normal">Driver</th>
                    <th className="p-4 font-normal text-center">Score</th>
                    <th className="p-4 font-normal text-center">Trips</th>
                    <th className="p-4 font-normal text-center">Loaded</th>
                    <th className="p-4 font-normal text-center">Empty</th>
                    <th className="p-4 font-normal text-center">Target</th>
                    <th className="p-4 font-normal text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {scores.map((s: any, i: number) => {
                    const targetScore = s.target?.recommended_score ?? 3;
                    const statusColor = s.total_score >= (s.target?.excellent_score ?? 4) ? 'text-emerald-400' :
                      s.total_score >= targetScore ? 'text-blue-400' :
                      s.total_score >= (s.target?.min_score ?? 2) ? 'text-amber-400' : 'text-red-400';
                    const statusLabel = s.total_score >= (s.target?.excellent_score ?? 4) ? 'Excellent' :
                      s.total_score >= targetScore ? 'On Track' :
                      s.total_score >= (s.target?.min_score ?? 2) ? 'Minimum' : 'Below Min';
                    return (
                      <tr key={s.profile_id} className="hover:bg-border-subtle/10 transition-colors">
                        <td className="p-4 text-text-muted font-mono text-center">{i + 1}</td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div>
                              <span className="font-bold text-text-bright">{s.full_name}</span>
                              {s.vehicle_id && <span className="ml-2 font-mono text-[10px] text-text-muted">({s.vehicle_id})</span>}
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className={cn("text-lg font-black", statusColor)}>{s.total_score}</span>
                        </td>
                        <td className="p-4 text-center font-mono text-text-muted">{s.total_trips}</td>
                        <td className="p-4 text-center font-mono text-emerald-400">{s.loaded_trips}</td>
                        <td className="p-4 text-center font-mono text-amber-400">{s.empty_trips}</td>
                        <td className="p-4 text-center font-mono text-text-muted">{targetScore}</td>
                        <td className="p-4 text-center">
                          <span className={cn("px-2 py-0.5 rounded-full text-[10px] border font-bold", 
                            s.total_score >= (s.target?.excellent_score ?? 4) ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                            s.total_score >= targetScore ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                            s.total_score >= (s.target?.min_score ?? 2) ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                            "bg-red-500/10 text-red-400 border-red-500/20"
                          )}>{statusLabel}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* DRIVER DIRECTORY */}
        <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-2xl">
          <div className="p-5 border-b border-border-subtle flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Driver Directory</h3>
              <p className="text-xs text-text-muted mt-0.5">Register and manage system drivers, assign supervising officers and vehicles.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative flex items-center w-[200px]">
                <Search size={14} className="absolute left-3 text-text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search drivers..."
                  className="w-full bg-bg-base border border-border-subtle rounded-xl py-2 pl-9 pr-4 text-xs text-text-bright placeholder-text-muted outline-none focus:border-text-muted/30 transition-colors"
                />
              </div>
              <select
                value={linkFilter}
                onChange={e => setLinkFilter(e.target.value as 'all' | 'linked' | 'unlinked')}
                className="bg-bg-base border border-border-subtle rounded-xl px-3 py-2 text-[11px] text-text-muted outline-none cursor-pointer appearance-none"
              >
                <option value="all">All</option>
                <option value="linked">Linked</option>
                <option value="unlinked">No Vehicle</option>
              </select>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'default' | 'name-asc' | 'name-desc' | 'assigned-asc' | 'assigned-desc')}
                className="bg-bg-base border border-border-subtle rounded-xl px-3 py-2 text-[11px] text-text-muted outline-none cursor-pointer appearance-none"
              >
                <option value="default">Default</option>
                <option value="name-asc">Name ↑</option>
                <option value="name-desc">Name ↓</option>
                <option value="assigned-asc">Assigned ↑</option>
                <option value="assigned-desc">Assigned ↓</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle">
                <tr>
                  {isAdmin && (
                    <th className="p-5 font-normal w-10">
                      <input type="checkbox" checked={filtered && filtered.length > 0 ? bulkSelectedDrivers.size === filtered.length : false} onChange={toggleAllBulkDrivers} className="w-4 h-4 rounded border-border-subtle bg-bg-base accent-blue-500 cursor-pointer" />
                    </th>
                  )}
                  <th className="p-5 font-normal">Driver Name</th>
                  <th className="p-5 font-normal">Phone</th>
                  <th className="p-5 font-normal">NRC</th>
                  <th className="p-5 font-normal">Supervising Officer</th>
                  <th className="p-5 font-normal">Linked Vehicle</th>
                  <th className="p-5 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {isLoading ? (
                  <tr><td colSpan={isAdmin ? 8 : 7} className="p-12 text-center"><Loader2 className="animate-spin inline mr-2 text-text-muted" /> Loading...</td></tr>
                ) : filtered && filtered.length > 0 ? (
                  filtered.map((drv: any) => {
                    const officer = profiles?.find((p: any) => p.id === drv.assigned_officer_id);
                    const driverScore = scores?.find((s: any) => s.full_name === drv.full_name);
                    return (
                      <tr key={drv.id} className="hover:bg-border-subtle/10 transition-colors">
                        {isAdmin && (
                          <td className="p-5 w-10">
                            <input type="checkbox" checked={bulkSelectedDrivers.has(drv.id)} onChange={() => toggleBulkDriver(drv.id)} onClick={e => e.stopPropagation()} className="w-4 h-4 rounded border-border-subtle bg-bg-base accent-blue-500 cursor-pointer" />
                          </td>
                        )}
                        <td className="p-5">
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-text-bright">{drv.full_name}</span>
                            {driverScore && (
                              <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded",
                                driverScore.total_score >= 3 ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-400"
                              )}>{driverScore.total_score} pts</span>
                            )}
                          </div>
                        </td>
                        <td className="p-5 font-mono text-text-muted">{drv.phone || <span className="italic">—</span>}</td>
                        <td className="p-5 font-mono text-text-muted">{drv.nrc || <span className="italic">—</span>}</td>
                        <td className="p-5">
                          {officer ? (
                            <span className="font-semibold text-blue-400">{officer.full_name}</span>
                          ) : (
                            <span className="text-text-muted italic">Unlinked</span>
                          )}
                        </td>
                        <td className="p-5">
                          {drv.vehicle_id ? (
                            <span className="font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">{drv.vehicle_id}</span>
                          ) : (
                            <span className="text-text-muted italic">Unassigned</span>
                          )}
                        </td>
                        <td className="p-5 text-right">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => openEditModal(drv)} className="p-2 hover:text-text-bright text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer" title="Edit"><Edit2 size={13} /></button>
                            <button onClick={() => handleDelete(drv.id)} className="p-2 hover:text-red-400 text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer" title="Delete"><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr><td colSpan={isAdmin ? 8 : 7} className="p-12 text-center text-text-muted font-mono">No drivers found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* BULK SUPERVISOR ASSIGNMENT BAR */}
      {isAdmin && bulkSelectedDrivers.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#18181B] border-t border-white/10 px-6 py-4 flex items-center gap-4 shadow-2xl animate-in slide-in-from-bottom-4 duration-300" style={{ marginLeft: 'var(--sidebar-width, 0px)' }}>
          <div className="flex items-center gap-2">
            <div className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-xs font-bold font-mono">{bulkSelectedDrivers.size}</div>
            <span className="text-xs text-text-muted">driver{bulkSelectedDrivers.size > 1 ? 's' : ''} selected</span>
          </div>
          <div className="flex-1 flex items-center gap-3">
            <select value={bulkSupervisorId} onChange={e => setBulkSupervisorId(e.target.value)} className="bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none cursor-pointer max-w-[300px]">
              <option value="">-- Select Supervisor --</option>
              {profiles?.map((p: any) => (
                <option key={p.id} value={p.id}>{p.full_name} ({p.department})</option>
              ))}
            </select>
            <button onClick={handleBulkAssignSupervisor} disabled={!bulkSupervisorId} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2">
              <LinkIcon size={14} /> Assign Supervisor
            </button>
          </div>
          <button onClick={() => { setBulkSelectedDrivers(new Set()); setBulkSupervisorId(''); }} className="text-text-muted hover:text-white text-xs font-bold px-3 py-2.5 cursor-pointer">Clear</button>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">
                {editingDriver ? 'Edit Driver' : 'Register New Driver'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Full Name</label>
                  <input required type="text" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="Driver name" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Phone</label>
                  <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="+260 XX XXX XXXX" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">NRC</label>
                  <input type="text" value={formData.nrc} onChange={e => setFormData({...formData, nrc: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="123456/78/9" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Supervising Officer</label>
                  <select value={formData.assigned_officer_id} onChange={e => setFormData({...formData, assigned_officer_id: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors cursor-pointer">
                    <option value="">— None —</option>
                    {profiles?.map((p: any) => (
                      <option key={p.id} value={p.id}>{p.full_name} ({p.department})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Vehicle</label>
                  <select value={formData.vehicle_id} onChange={e => setFormData({...formData, vehicle_id: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors cursor-pointer">
                    <option value="">— Unassigned —</option>
                    {vehicles?.map((v: any) => (
                      <option key={v.id} value={v.id}>{v.id} {v.driver ? `(Current: ${v.driver})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-colors cursor-pointer text-xs">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors cursor-pointer text-xs">
                  {editingDriver ? 'Save Changes' : 'Register Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ATTENDANCE REGISTER MODAL */}
      {showAttendanceRegister && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-[90vw] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-white/5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <CheckCircle size={18} className="text-emerald-400" />
                <div>
                  <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">
                    Driver Attendance Register
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    {attendanceRange.start.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} – {attendanceRange.end.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowAttendanceRegister(false)} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><X size={20} /></button>
            </div>
            <div className="overflow-auto p-4">
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle sticky top-0 z-10">
                  <tr>
                    <th className="p-3 font-normal sticky left-0 bg-bg-sidebar/50 z-10 min-w-[180px]">Driver</th>
                    {attendanceRange.days.map((d) => (
                      <th key={formatDateKey(d)} className={cn(
                        "p-2 text-center font-normal w-8",
                        d.getDay() === 0 || d.getDay() === 6 ? "text-red-400/60" : ""
                      )}>
                        <div className="flex flex-col items-center">
                          <span>{d.getDate()}</span>
                          <span className="text-[8px]">{d.toLocaleDateString('en-GB', { month: 'short' })}</span>
                        </div>
                      </th>
                    ))}
                    <th className="p-2 text-center font-normal w-12">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {(drivers?.filter((d: any) => d.assigned_officer_id) || []).length > 0 ? (
                    drivers?.filter((d: any) => d.assigned_officer_id).map((drv: any) => {
                      let presentCount = 0;
                      let totalDays = attendanceRange.days.length;
                      attendanceRange.days.forEach((d) => {
                        const key = `${drv.id}-${formatDateKey(d)}`;
                        if (attendanceMap.get(key) === true) presentCount++;
                      });
                      const pct = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;
                      return (
                        <tr key={drv.id} className="hover:bg-border-subtle/10 transition-colors">
                          <td className="p-3 font-bold text-text-bright sticky left-0 bg-[#18181B] z-10 border-r border-border-subtle/50">
                            <div className="flex items-center gap-2">
                              <span className="truncate max-w-[150px]">{drv.full_name}</span>
                            </div>
                          </td>
                          {attendanceRange.days.map((d) => {
                            const dateKey = formatDateKey(d);
                            const mapKey = `${drv.id}-${dateKey}`;
                            const isPresent = attendanceMap.get(mapKey) ?? null;
                            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                            return (
                              <td key={dateKey} className={cn(
                                "p-0 text-center",
                                isWeekend ? "bg-border-subtle/5" : ""
                              )}>
                                <label className="flex items-center justify-center w-full h-full py-1.5 cursor-pointer hover:bg-emerald-500/10 transition-colors">
                                  <input
                                    type="checkbox"
                                    checked={isPresent === true}
                                    onChange={() => toggleAttendanceMutation.mutate({
                                      driverId: drv.id,
                                      date: dateKey,
                                      isPresent: isPresent === true ? false : true
                                    })}
                                    className="w-4 h-4 rounded border border-white/20 bg-transparent cursor-pointer accent-emerald-500"
                                  />
                                </label>
                              </td>
                            );
                          })}
                          <td className="p-3 text-center font-mono">
                            <span className={cn(
                              "text-sm font-black",
                              pct >= 80 ? "text-emerald-400" : pct >= 50 ? "text-amber-400" : "text-red-400"
                            )}>{pct}%</span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr><td colSpan={attendanceRange.days.length + 2} className="p-12 text-center text-text-muted font-mono">No drivers assigned to a trucker yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
