import React, { useState, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { Loader2, Search, Filter, Truck, User, ArrowRight, X, Phone, FileText, Hash, Route, Link2, Unlink, Save, History, Edit3, Check, Wrench, Calendar, MapPin, MessageSquare, Plus, Upload, CheckCircle, AlertCircle, ClipboardList } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const statusColors: Record<string, string> = {
  "Delivered": "bg-status-delivered/10 text-status-delivered border-status-delivered/20",
  "Loading": "bg-status-loading/10 text-status-loading border-status-loading/20",
  "In Transit": "bg-status-intransit/10 text-status-intransit border-status-intransit/20",
  "Cancelled": "bg-status-cancelled/10 text-status-cancelled border-status-cancelled/20",
  "Delayed": "bg-status-delayed/10 text-status-delayed border-status-delayed/20",
  "In the Yard": "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  "Workshop": "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  "Standby": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Out of Fuel": "bg-orange-500/10 text-orange-400 border-orange-500/20"
};

export function VehiclesContent() {
  const queryClient = useQueryClient();
  const authUser = getAuthUser();
  const isAdmin = authUser?.role === 'admin';

  const { data: profile } = useQuery({
    queryKey: ['currentUserProfile', authUser?.id],
    queryFn: async () => {
      if (!authUser?.id) return null;
      const { data, error } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!authUser?.id
  });

  const isTruckerOrAdmin = profile?.department === 'Trucking' || profile?.system_role === 'ADMIN' || isAdmin;

  const [isNominationModalOpen, setIsNominationModalOpen] = useState(false);
  const [nominationForm, setNominationForm] = useState({
    loadingPoint: 'BOFFAR',
    destination: 'GLOBALCORE',
    cargo: 'BUILDING MATERIALS'
  });

  const nominateMutation = useMutation({
    mutationFn: async (payload: any) => {
      const { error: nomError } = await supabase.from('nominations').insert([{
        vehicle_id: selectedVehicle.id,
        driver_name: selectedVehicle.driver || "N/A",
        horse_no: selectedVehicle.horse || "N/A",
        trailer_no: selectedVehicle.trailer || "N/A",
        contact: selectedVehicle.driver_phone || "N/A",
        loading_point: payload.loadingPoint,
        destination: payload.destination,
        cargo: payload.cargo,
        status: 'PENDING',
        created_by: authUser?.id || null
      }]);
      if (nomError) throw nomError;

      const { error: notifError } = await supabase.from('notifications').insert([{
        title: 'New Free Truck Nominated',
        message: `Truck H${selectedVehicle.id.replace('H', '')} (${selectedVehicle.driver || 'No Driver'}) has been nominated to ${payload.destination} for ${payload.cargo} by ${authUser?.name || 'Trucker'}.`,
        type: 'NOMINATION',
        target_department: 'Operations',
        read: false
      }]);
      if (notifError) throw notifError;

      return { success: true };
    },
    onSuccess: () => {
      setIsNominationModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
      alert("Truck nominated successfully. Operations and Dispatch have been notified!");
    },
    onError: (err: any) => {
      alert(`Error nominating truck: ${err.message}`);
    }
  });

  const handleNominateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    nominateMutation.mutate(nominationForm);
  };

  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [assignMode, setAssignMode] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [driverSearchQuery, setDriverSearchQuery] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [showHistory, setShowHistory] = useState(false);
  const [showRouteHistory, setShowRouteHistory] = useState(false);
  const [routeDateFrom, setRouteDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10);
  });
  const [routeDateTo, setRouteDateTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddTruck, setShowAddTruck] = useState(false);
  const [addTruckForm, setAddTruckForm] = useState({
    id: '', horse: '', trailer: '', driver: '', driver_phone: '', driver_nrc: '',
    location: '', fuel: 100, mileage: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ ok: number; fail: number; errors: string[] } | null>(null);
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'new' | 'old'>('all');
  const [linkFilter, setLinkFilter] = useState<'all' | 'linked' | 'unlinked'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'name-asc' | 'name-desc'>('default');
  const [supervisorEditMode, setSupervisorEditMode] = useState(false);
  const [selectedSupervisorId, setSelectedSupervisorId] = useState('');
  const [bulkSelectedVehicles, setBulkSelectedVehicles] = useState<Set<string>>(new Set());
  const [bulkSupervisorId, setBulkSupervisorId] = useState('');

  const getVehicleNum = (id: string) => parseInt(id.replace(/[^0-9]/g, ''), 10) || 0;

  const { data, isLoading } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('*');
      if (error) throw new Error('Failed to fetch vehicles data');
      return data;
    }
  });

  const newOldThreshold = useMemo(() => {
    if (!data || data.length === 0) return 0;
    const nums = data.map((v: any) => getVehicleNum(v.id)).sort((a: number, b: number) => a - b);
    return nums[Math.floor(nums.length / 2)];
  }, [data]);

  const filteredData = useMemo(() => {
    if (!data) return [];
    if (vehicleFilter === 'all') return data;
    const threshold = newOldThreshold;
    return data.filter((v: any) => {
      const num = getVehicleNum(v.id);
      return vehicleFilter === 'new' ? num >= threshold : num < threshold;
    });
  }, [data, vehicleFilter, newOldThreshold]);

  const { data: allDrivers } = useQuery({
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

  const { data: serviceHistory } = useQuery({
    queryKey: ['workshopLogs', selectedVehicle?.id],
    queryFn: async () => {
      if (!selectedVehicle?.id) return [];
      const { data, error } = await supabase
        .from('workshop_logs')
        .select('*')
        .eq('vehicle_id', selectedVehicle.id)
        .order('date_entered', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: showHistory && !!selectedVehicle?.id,
  });

  const { data: routeHistory, isLoading: loadingRouteHistory } = useQuery({
    queryKey: ['trackingLogs', selectedVehicle?.id, routeDateFrom, routeDateTo],
    queryFn: async () => {
      if (!selectedVehicle?.id) return [];
      const fromISO = new Date(routeDateFrom + 'T00:00:00').toISOString();
      const toISO = new Date(routeDateTo + 'T23:59:59').toISOString();
      const { data, error } = await supabase
        .from('tracking_logs')
        .select('*')
        .eq('vehicle_id', selectedVehicle.id)
        .gte('timestamp', fromISO)
        .lte('timestamp', toISO)
        .order('timestamp', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: showRouteHistory && !!selectedVehicle?.id,
  });

  const driverByVehicle: Record<string, any> = {};
  allDrivers?.forEach((d: any) => {
    if (d.vehicle_id) driverByVehicle[d.vehicle_id] = d;
  });

  const availableDrivers = useMemo(() => {
    return allDrivers?.filter((d: any) =>
      (!d.vehicle_id || d.vehicle_id === selectedVehicle?.id) &&
      (!driverSearchQuery ||
        d.full_name?.toLowerCase().includes(driverSearchQuery.toLowerCase()) ||
        d.nrc?.toLowerCase().includes(driverSearchQuery.toLowerCase()) ||
        d.phone?.toLowerCase().includes(driverSearchQuery.toLowerCase()))
    ) || [];
  }, [allDrivers, selectedVehicle, driverSearchQuery]);

  const handleAssign = async () => {
    if (!selectedVehicle || !selectedDriverId) return;
    const driver = allDrivers?.find((d: any) => d.id === selectedDriverId);
    if (!driver) return;

    try {
      const { error: err1 } = await supabase.from('drivers').update({ vehicle_id: selectedVehicle.id }).eq('id', driver.id);
      if (err1) throw err1;
      const { error: err2 } = await supabase.from('vehicles').update({
        driver: driver.full_name,
        driver_phone: driver.phone,
        driver_nrc: driver.nrc
      }).eq('id', selectedVehicle.id);
      if (err2) throw err2;

      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
      setAssignMode(false);
      setSelectedDriverId('');
    } catch (err: any) {
      alert(`Error assigning driver: ${err.message}`);
    }
  };

  const handleUnassign = async () => {
    if (!selectedVehicle || !window.confirm(`Unassign driver from ${selectedVehicle.id}?`)) return;

    try {
      const current = driverByVehicle[selectedVehicle.id];
      if (current) {
        const { error: err1 } = await supabase.from('drivers').update({ vehicle_id: null }).eq('id', current.id);
        if (err1) throw err1;
      }
      const { error: err2 } = await supabase.from('vehicles').update({
        driver: '',
        driver_phone: '',
        driver_nrc: ''
      }).eq('id', selectedVehicle.id);
      if (err2) throw err2;

      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
    } catch (err: any) {
      alert(`Error unassigning driver: ${err.message}`);
    }
  };

  const handleAssignSupervisor = async () => {
    if (!linkedDriver) return;
    const supervisorId = selectedSupervisorId || null;
    try {
      const { error } = await supabase.from('drivers').update({ assigned_officer_id: supervisorId }).eq('id', linkedDriver.id);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
      setSupervisorEditMode(false);
    } catch (err: any) {
      alert(`Error assigning supervisor: ${err.message}`);
    }
  };

  const toggleBulkVehicle = (id: string) => {
    setBulkSelectedVehicles(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAllBulkVehicles = () => {
    const visible = filteredData?.filter((v: any) => {
      if (linkFilter === 'linked' && !driverByVehicle[v.id]) return false;
      if (linkFilter === 'unlinked' && driverByVehicle[v.id]) return false;
      if (searchQuery &&
        !v.id.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !v.driver?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !v.status?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !v.horse?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    }).map((v: any) => v.id) || [];
    if (bulkSelectedVehicles.size === visible.length) {
      setBulkSelectedVehicles(new Set());
    } else {
      setBulkSelectedVehicles(new Set(visible));
    }
  };

  const handleBulkAssignSupervisor = async () => {
    if (!bulkSupervisorId || bulkSelectedVehicles.size === 0) return;
    try {
      for (const vehicleId of bulkSelectedVehicles) {
        const linked = driverByVehicle[vehicleId];
        if (linked) {
          await supabase.from('drivers').update({ assigned_officer_id: bulkSupervisorId }).eq('id', linked.id);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['driversData'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      setBulkSelectedVehicles(new Set());
      setBulkSupervisorId('');
      alert(`Assigned supervisor to ${bulkSelectedVehicles.size} vehicle${bulkSelectedVehicles.size > 1 ? 's' : ''}.`);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const enableEdit = () => {
    setEditForm({
      id: selectedVehicle.id,
      horse: selectedVehicle.horse || '',
      trailer: selectedVehicle.trailer || '',
      last_maintenance: selectedVehicle.last_maintenance || '',
      expected_date: selectedVehicle.expected_date || '',
      comment: selectedVehicle.comment || '',
      location: selectedVehicle.location || '',
      offload_location: selectedVehicle.offload_location || '',
      mileage: selectedVehicle.mileage || 0,
      fuel: selectedVehicle.fuel || 0,
    });
    setEditMode(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedVehicle) return;
    const oldId = selectedVehicle.id;
    const newId = editForm.id;
    const idChanged = oldId !== newId;

    try {
      const { id: _, ...rest } = editForm;
      const cleanRest = { ...rest, last_maintenance: rest.last_maintenance || null, expected_date: rest.expected_date || null };

      if (idChanged) {
        const { error: renameError } = await supabase.rpc('update_vehicle_id', { old_id: oldId, new_id: newId });
        if (renameError) throw renameError;
        const { error: updateError } = await supabase.from('vehicles').update(cleanRest).eq('id', newId);
        if (updateError) throw updateError;
      } else {
        const { error: updateError } = await supabase.from('vehicles').update(cleanRest).eq('id', oldId);
        if (updateError) throw updateError;
      }

      setSelectedVehicle({ ...selectedVehicle, ...editForm });
      setEditMode(false);
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
    } catch (err: any) {
      alert(`Error saving: ${err.message}`);
    }
  };

  const handleAddTruck = async () => {
    if (!addTruckForm.id.trim()) {
      alert('Vehicle ID is required.');
      return;
    }
    try {
      const { error } = await supabase.rpc('import_vehicle', {
        p_id: addTruckForm.id.toUpperCase(),
        p_horse: addTruckForm.horse || '',
        p_trailer: addTruckForm.trailer || '',
        p_driver: addTruckForm.driver || '',
        p_driver_phone: addTruckForm.driver_phone || '',
        p_driver_nrc: addTruckForm.driver_nrc || '',
        p_location: addTruckForm.location || '',
        p_fuel: addTruckForm.fuel ?? 100,
        p_mileage: addTruckForm.mileage ?? 0,
        p_status: 'Enroute to Yard',
      });
      if (error) throw error;
      setShowAddTruck(false);
      setAddTruckForm({ id: '', horse: '', trailer: '', driver: '', driver_phone: '', driver_nrc: '', location: '', fuel: 100, mileage: 0 });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
    } catch (err: any) {
      alert(`Error adding truck: ${err.message}`);
    }
  };

  const handleVehicleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

      // Dynamically locate the header row containing a vehicle identifier
      let headerRowIdx = -1;
      for (let r = 0; r < raw.length; r++) {
        const row = raw[r];
        if (!row || row.length === 0) continue;
        const hasVehicleId = row.some(cell => {
          const s = String(cell ?? '').trim().toUpperCase();
          return (
            s === 'VEHICLE ID' ||
            s === 'VERHICLE ID' ||
            s === 'ID' ||
            s === 'VEHICLE' ||
            s === 'TRUCK ID' ||
            s === 'TRUCK NO' ||
            s === 'TRUCK NO.' ||
            s === 'TRUCK'
          );
        });
        if (hasVehicleId) {
          headerRowIdx = r;
          break;
        }
      }

      if (headerRowIdx === -1) {
        headerRowIdx = 0; // fallback to first row if not found
      }

      const headers: string[] = raw[headerRowIdx].map((h: any) => String(h ?? '').trim().toUpperCase());
      const dataRows = raw.slice(headerRowIdx + 1);

      const dbColMap: Record<string, string> = {
        'VEHICLE ID': 'id',
        'VERHICLE ID': 'id',
        'ID': 'id',
        'VEHICLE': 'id',
        'TRUCK ID': 'id',
        'TRUCK NO': 'id',
        'TRUCK NO.': 'id',
        'TRUCK': 'id',
        'HORSE NO.': 'horse',
        'HORSE NO': 'horse',
        'HORSE LICENSE': 'horse',
        'HORSE': 'horse',
        'TRAILER NO.': 'trailer',
        'TRAILER NO': 'trailer',
        'TRAILER LICENSE': 'trailer',
        'TRAILER': 'trailer',
        'DRIVER NAME': 'driver',
        'DRIVER': 'driver',
        'PHONE NUMBER': 'driver_phone',
        'PHONE': 'driver_phone',
        'DRIVER PHONE': 'driver_phone',
        'NRC': 'driver_nrc',
        'DRIVER NRC': 'driver_nrc',
        'STATUS': 'status',
        'LOCATION': 'location',
        'LAST MAINTENANCE': 'last_maintenance',
        'EXPECTED DATE': 'expected_date',
        'COMMENT': 'comment',
        'MILEAGE': 'mileage',
        'FUEL': 'fuel',
        'SPEED': 'speed',
      };

      const colIdx: { idx: number; dbCol: string }[] = [];
      for (let c = 0; c < headers.length; c++) {
        const h = headers[c];
        const dbCol = dbColMap[h];
        if (dbCol) colIdx.push({ idx: c, dbCol });
      }

      let ok = 0;
      let fail = 0;
      const errs: string[] = [];
      const mappedList: any[] = [];
      const rowNumMap: Record<string, number> = {};

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        if (!row || row.length === 0) continue;

        // Skip completely blank rows (all cells are empty, null, or only whitespace)
        const hasData = row.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== '');
        if (!hasData) continue;

        const mapped: Record<string, any> = {};

        for (const { idx, dbCol } of colIdx) {
          const val = row[idx];
          if (val !== undefined && val !== null && val !== '') {
            mapped[dbCol] = String(val).trim();
          }
        }

        const rowNum = i + headerRowIdx + 2;
        if (!mapped.id) {
          fail++;
          errs.push(`Row ${rowNum}: missing VEHICLE ID`);
          continue;
        }

        mapped.id = mapped.id.toUpperCase();
        mapped.trips_made = 0;
        mapped.offloads_materials = 0;
        if (!mapped.status) mapped.status = 'Enroute to Yard';
        if (!mapped.fuel) mapped.fuel = 100;
        if (!mapped.mileage) mapped.mileage = 0;
        if (!mapped.driver) mapped.driver = '';
        if (!mapped.horse) mapped.horse = '';
        if (!mapped.trailer) mapped.trailer = '';
        if (!mapped.driver_phone) mapped.driver_phone = '';
        if (!mapped.driver_nrc) mapped.driver_nrc = '';
        if (!mapped.location) mapped.location = '';

        mappedList.push(mapped);
        rowNumMap[mapped.id] = rowNum;
      }

      if (mappedList.length > 0) {
        const { data: resData, error: rpcError } = await supabase.rpc('import_vehicles_bulk', { p_vehicles: mappedList });
        if (rpcError) {
          fail += mappedList.length;
          errs.push(`Bulk import failed: ${rpcError.message}`);
        } else if (resData) {
          for (const item of resData) {
            if (item.status === 'imported') {
              ok++;
            } else {
              fail++;
              const rowNum = rowNumMap[item.imported_row] || 'Unknown';
              errs.push(`Row ${rowNum} ("${item.imported_row}"): ${item.status}`);
            }
          }
        }
      }

      setImportResult({ ok, fail, errors: errs });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
    } catch (err: any) {
      setImportResult({ ok: 0, fail: 0, errors: [err.message || 'Failed to parse file'] });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const linkedDriver = selectedVehicle ? driverByVehicle[selectedVehicle.id] : null;

  const profileById: Record<string, any> = {};
  profiles?.forEach((p: any) => {
    profileById[p.id] = p;
  });

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
        <div className="flex items-center text-sm font-medium">
          <span className="text-text-muted">Kinetic Labs</span>
          <span className="mx-2 text-text-muted">/</span>
          <span className="text-text-bright">Vehicles Registry</span>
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
                Imported {importResult.ok} truck{importResult.ok !== 1 ? 's' : ''}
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

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row p-6 gap-6">
        {/* Main Fleet Table */}
        <div className="bg-bg-surface border border-border-subtle rounded-xl flex flex-col overflow-hidden flex-1">
          <div className="p-4 border-b border-border-subtle flex justify-between items-center">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-text-bright">Your Active Fleet</h4>
            <div className="flex gap-2">
              <div className="relative bg-bg-sidebar/80 backdrop-blur-md rounded-xl border border-border-subtle flex items-center w-[200px] overflow-hidden">
                <Search size={14} className="absolute left-3 text-text-muted" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search vehicle..." 
                  className="bg-transparent border-none outline-none text-xs px-8 py-2 w-full text-text-bright placeholder-text-muted" 
                />
              </div>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleVehicleImport} className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} disabled={importing} className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 w-9 h-9 flex items-center justify-center rounded-xl hover:bg-emerald-600/30 transition-all cursor-pointer disabled:opacity-50" title="Import Excel">
                {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              </button>
              <button onClick={() => setShowAddTruck(true)} className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 w-9 h-9 flex items-center justify-center rounded-xl hover:bg-emerald-600/30 transition-all cursor-pointer" title="Add Truck">
                <Plus size={16} />
              </button>
              <select
                value={linkFilter}
                onChange={e => setLinkFilter(e.target.value as 'all' | 'linked' | 'unlinked')}
                className="bg-bg-sidebar/80 border border-border-subtle rounded-xl px-3 py-2 text-[11px] text-text-muted outline-none cursor-pointer appearance-none"
              >
                <option value="all">All</option>
                <option value="linked">Linked</option>
                <option value="unlinked">No Driver</option>
              </select>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'default' | 'name-asc' | 'name-desc')}
                className="bg-bg-sidebar/80 border border-border-subtle rounded-xl px-3 py-2 text-[11px] text-text-muted outline-none cursor-pointer appearance-none"
              >
                <option value="default">Default</option>
                <option value="name-asc">Name ↑</option>
                <option value="name-desc">Name ↓</option>
              </select>
            </div>
          </div>

          {/* New / Old Tabs */}
          <div className="flex gap-0.5 px-4 py-2 bg-bg-sidebar/50 border-b border-border-subtle">
            {(['all', 'new', 'old'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setVehicleFilter(tab)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all",
                  vehicleFilter === tab
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-sm"
                    : "text-text-muted hover:text-text-bright hover:bg-border-subtle/50 border border-transparent"
                )}
              >
                {tab === 'all' ? 'All Trucks' : tab === 'new' ? '🆕 New Trucks' : '🔧 Old Trucks'}
              </button>
            ))}
            <span className="ml-auto text-[10px] text-text-muted font-mono self-center">
              {filteredData.length} / {data?.length || 0} vehicles
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {isLoading || !data ? (
              <div className="h-full w-full flex items-center justify-center">
                <Loader2 className="animate-spin w-8 h-8 text-text-muted" />
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-bg-sidebar text-text-muted uppercase text-[10px] sticky top-0 z-10 shadow-sm border-b border-border-subtle">
                  <tr>
                    {isAdmin && (
                      <th className="p-4 font-normal w-10">
                        <input type="checkbox" checked={bulkSelectedVehicles.size > 0 && bulkSelectedVehicles.size === filteredData.filter((v: any) => { if (linkFilter === 'linked' && !driverByVehicle[v.id]) return false; if (linkFilter === 'unlinked' && driverByVehicle[v.id]) return false; if (searchQuery && !v.id.toLowerCase().includes(searchQuery.toLowerCase()) && !v.driver?.toLowerCase().includes(searchQuery.toLowerCase()) && !v.status?.toLowerCase().includes(searchQuery.toLowerCase()) && !v.horse?.toLowerCase().includes(searchQuery.toLowerCase())) return false; return true; }).length} onChange={toggleAllBulkVehicles} className="w-4 h-4 rounded border-border-subtle bg-bg-base accent-blue-500 cursor-pointer" />
                      </th>
                    )}
                    <th className="p-4 font-normal">Vehicle ID</th>
                    <th className="p-4 font-normal">Assigned Driver</th>
                    <th className="p-4 font-normal">Status</th>
                    <th className="p-4 font-normal hidden lg:table-cell">Telemetry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredData
                    .filter((v: any) => {
                      if (linkFilter === 'linked' && !driverByVehicle[v.id]) return false;
                      if (linkFilter === 'unlinked' && driverByVehicle[v.id]) return false;
                      if (searchQuery &&
                        !v.id.toLowerCase().includes(searchQuery.toLowerCase()) &&
                        !v.driver?.toLowerCase().includes(searchQuery.toLowerCase()) &&
                        !v.status?.toLowerCase().includes(searchQuery.toLowerCase()) &&
                        !v.horse?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                      return true;
                    })
                    .sort((a: any, b: any) => {
                      if (sortBy === 'name-asc') {
                        const na = (driverByVehicle[a.id]?.full_name || a.driver || '').toLowerCase();
                        const nb = (driverByVehicle[b.id]?.full_name || b.driver || '').toLowerCase();
                        return na.localeCompare(nb);
                      }
                      if (sortBy === 'name-desc') {
                        const na = (driverByVehicle[a.id]?.full_name || a.driver || '').toLowerCase();
                        const nb = (driverByVehicle[b.id]?.full_name || b.driver || '').toLowerCase();
                        return nb.localeCompare(na);
                      }
                      return 0;
                    })
                    .map((vehicle: any) => {
                      const vDriver = driverByVehicle[vehicle.id];
                      return (
                      <tr 
                        key={vehicle.id} 
                        onClick={() => setSelectedVehicle(vehicle)}
                        className={cn(
                          "hover:bg-border-subtle/30 transition-colors cursor-pointer",
                          selectedVehicle?.id === vehicle.id ? "bg-border-subtle/50" : ""
                        )}
                      >
                        {isAdmin && (
                          <td className="p-4 w-10">
                            <input type="checkbox" checked={bulkSelectedVehicles.has(vehicle.id)} onChange={() => toggleBulkVehicle(vehicle.id)} onClick={e => e.stopPropagation()} className="w-4 h-4 rounded border-border-subtle bg-bg-base accent-blue-500 cursor-pointer" />
                          </td>
                        )}
                        <td className="p-4 font-mono text-text-bright font-bold">{vehicle.id}</td>
                        <td className="p-4">
                          {vDriver ? (
                            <span className="font-semibold text-text-bright">{vDriver.full_name}</span>
                          ) : (
                            <span className="text-red-400/60 italic text-[10px] font-bold uppercase">NO DRIVER</span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] border font-bold tracking-wider uppercase",
                            statusColors[vehicle.status] || "bg-border-subtle/50 text-text-bright border-border-subtle"
                          )}>
                            {vehicle.status}
                          </span>
                        </td>
                        <td className="p-4 hidden lg:table-cell text-text-muted font-mono text-[10px]">
                          Fuel: {vehicle.fuel}% • Spd: {vehicle.speed}km/h
                        </td>
                      </tr>
                    )})}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Selected Vehicle Panel */}
        {selectedVehicle && (
          <div className="w-full md:w-[400px] bg-bg-surface border border-border-subtle rounded-xl flex flex-col overflow-y-auto animate-in slide-in-from-right-8 duration-300">
             <div className="p-6 border-b border-border-subtle flex items-center justify-between sticky top-0 bg-bg-surface z-10">
                <div className="flex items-center gap-3">
                   <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center font-bold font-mono">
                      {selectedVehicle.id}
                   </div>
                   <div>
                     <div className="font-bold text-text-bright text-lg">Unit Details</div>
                     <div className="text-xs text-text-muted">Fleet Information Registry</div>
                   </div>
                </div>
                <button onClick={() => { setSelectedVehicle(null); setAssignMode(false); setEditMode(false); }} className="p-2 hover:bg-bg-sidebar rounded-full text-text-muted transition">
                   <X size={18} />
                </button>
             </div>

             <div className="p-6 space-y-8">
                {/* Driver Details */}
                <div className="space-y-4">
                   <div className="flex items-center gap-2 text-text-muted uppercase text-[10px] font-bold tracking-widest border-b border-border-subtle pb-2">
                     <User size={14} /> Driver Intelligence
                   </div>
                   
                   {linkedDriver ? (
                     <div className="grid gap-3">
                        <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                           <div className="text-[10px] text-text-muted uppercase mb-1 font-bold">Full Name</div>
                           <div className="text-sm font-bold text-text-bright">{linkedDriver.full_name}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                             <div className="flex items-center gap-1.5 text-[10px] text-text-muted uppercase mb-1 font-bold">
                               <FileText size={12} /> NRC
                             </div>
                             <div className="text-xs font-mono font-bold text-text-bright">{linkedDriver.nrc || "N/A"}</div>
                          </div>
                          <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                             <div className="flex items-center gap-1.5 text-[10px] text-text-muted uppercase mb-1 font-bold">
                               <Phone size={12} /> Contact
                             </div>
                             <div className="text-xs font-mono font-bold text-text-bright">{linkedDriver.phone || "N/A"}</div>
                          </div>
                         </div>
                        <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                          <div className="flex items-center justify-between mb-1">
                            <div className="text-[10px] text-text-muted uppercase font-bold">Supervising Officer</div>
                            {isAdmin && !supervisorEditMode && (
                              <button onClick={() => { setSupervisorEditMode(true); setSelectedSupervisorId(linkedDriver.assigned_officer_id || ''); }} className="text-blue-400 hover:text-blue-300 text-[10px] font-bold">
                                Change
                              </button>
                            )}
                          </div>
                          {supervisorEditMode ? (
                            <div className="space-y-2">
                              <select
                                value={selectedSupervisorId}
                                onChange={e => setSelectedSupervisorId(e.target.value)}
                                className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500/50 outline-none"
                              >
                                <option value="">None</option>
                                {profiles?.map((p: any) => (
                                  <option key={p.id} value={p.id}>{p.full_name} ({p.department || 'N/A'})</option>
                                ))}
                              </select>
                              <div className="flex gap-2">
                                <button onClick={() => setSupervisorEditMode(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-1.5 rounded-lg text-[10px]">Cancel</button>
                                <button onClick={handleAssignSupervisor} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 rounded-lg text-[10px]">Assign</button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs font-bold text-text-bright">
                              {linkedDriver.assigned_officer_id
                                ? (profileById[linkedDriver.assigned_officer_id]?.full_name || 'Unknown')
                                : <span className="text-red-400/60">No supervisor assigned</span>
                              }
                            </div>
                          )}
                        </div>
                        {isAdmin && (
                          <button onClick={handleUnassign} className="w-full bg-red-500/10 border border-red-500/20 text-red-400 font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-red-500/20 transition-all text-xs">
                            <Unlink size={14} /> Unassign Driver
                          </button>
                        )}
                      </div>
                   ) : (
                     <div className="space-y-3">
                       <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-5 text-center">
                         <User size={28} className="mx-auto mb-2 text-red-400/40" />
                         <div className="text-sm font-black text-red-400/60 uppercase">NO DRIVER</div>
                         <div className="text-[10px] text-text-muted mt-1">No driver is currently assigned to this vehicle</div>
                       </div>

                       {isAdmin && !assignMode && (
                         <button onClick={() => { setAssignMode(true); setSelectedDriverId(''); }} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all text-xs">
                           <Link2 size={14} /> Assign Driver
                         </button>
                       )}

                        {isAdmin && assignMode && (
                          <div className="bg-bg-sidebar border border-border-subtle rounded-xl p-4 space-y-3">
                            <label className="text-[10px] uppercase font-bold text-text-muted">Find & Assign Driver</label>
                            <div className="relative">
                              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                              <input
                                type="text"
                                value={driverSearchQuery}
                                onChange={(e) => { setDriverSearchQuery(e.target.value); setSelectedDriverId(''); }}
                                placeholder="Search by name, NRC, or phone..."
                                className="w-full bg-[#0E0E11] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none"
                                autoFocus
                              />
                            </div>
                            <div className="max-h-[180px] overflow-y-auto space-y-1 bg-[#0E0E11] rounded-xl p-1 border border-white/5">
                              {availableDrivers.length === 0 ? (
                                <div className="text-center py-4 text-[10px] text-text-muted italic">
                                  {driverSearchQuery ? 'No matching drivers found' : 'No available drivers'}
                                </div>
                              ) : (
                                availableDrivers.map((d: any) => (
                                  <button
                                    key={d.id}
                                    onClick={() => setSelectedDriverId(selectedDriverId === d.id ? '' : d.id)}
                                    className={cn(
                                      "w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex items-center justify-between border",
                                      selectedDriverId === d.id
                                        ? "bg-blue-600/20 border-blue-500/30 text-white"
                                        : "hover:bg-white/5 border-transparent text-text-muted hover:text-white"
                                    )}
                                  >
                                    <div>
                                      <div className="font-bold">{d.full_name}</div>
                                      <div className="text-[10px] opacity-60">{d.nrc || 'No NRC'}{d.phone ? ` \u2022 ${d.phone}` : ''}</div>
                                    </div>
                                    {selectedDriverId === d.id && <Check size={14} className="text-blue-400 shrink-0" />}
                                  </button>
                                ))
                              )}
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => { setAssignMode(false); setDriverSearchQuery(''); }} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-2 rounded-xl transition-all text-xs">Cancel</button>
                              <button onClick={() => { handleAssign(); setDriverSearchQuery(''); }} disabled={!selectedDriverId} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 rounded-xl flex items-center justify-center gap-2 transition-all text-xs">
                                <Save size={14} /> Assign Driver
                              </button>
                            </div>
                          </div>
                        )}

                       {!isAdmin && (
                         <div className="text-[10px] text-text-muted text-center italic">Only the admin can assign drivers</div>
                       )}
                     </div>
                   )}
                </div>

                {/* Asset Specifications + Editable Fields */}
                <div className="space-y-4">
                   <div className="flex items-center justify-between gap-2 text-text-muted uppercase text-[10px] font-bold tracking-widest border-b border-border-subtle pb-2">
                     <div className="flex items-center gap-2"><Truck size={14} /> Asset Specifications</div>
                     {isAdmin && !editMode && (
                       <button onClick={enableEdit} className="text-blue-400 hover:text-blue-300 flex items-center gap-1 text-[10px] font-bold">
                         <Edit3 size={12} /> Edit
                       </button>
                     )}
                   </div>

                    {editMode ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-[9px] uppercase font-bold text-text-muted block mb-1 flex items-center gap-1"><Hash size={10} /> Fleet Number</label>
                          <input value={editForm.id} onChange={e => setEditForm({...editForm, id: e.target.value.toUpperCase()})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Horse License</label>
                            <input value={editForm.horse} onChange={e => setEditForm({...editForm, horse: e.target.value})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                          </div>
                          <div>
                            <label className="text-[9px] uppercase font-bold text-text-muted block mb-1">Trailer License</label>
                            <input value={editForm.trailer} onChange={e => setEditForm({...editForm, trailer: e.target.value})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                          </div>
                        </div>
                       <div className="grid grid-cols-2 gap-3">
                         <div>
                           <label className="text-[9px] uppercase font-bold text-text-muted block mb-1 flex items-center gap-1"><Calendar size={10} /> Last Maintenance</label>
                           <input value={editForm.last_maintenance} onChange={e => setEditForm({...editForm, last_maintenance: e.target.value})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                         </div>
                         <div>
                           <label className="text-[9px] uppercase font-bold text-text-muted block mb-1 flex items-center gap-1"><Calendar size={10} /> Expected Date</label>
                           <input value={editForm.expected_date} onChange={e => setEditForm({...editForm, expected_date: e.target.value})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                         </div>
                       </div>
                       <div>
                         <label className="text-[9px] uppercase font-bold text-text-muted block mb-1 flex items-center gap-1"><MapPin size={10} /> Location</label>
                         <input value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value})} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50" />
                       </div>
                       <div>
                         <label className="text-[9px] uppercase font-bold text-text-muted block mb-1 flex items-center gap-1"><MessageSquare size={10} /> Comment</label>
                         <textarea value={editForm.comment} onChange={e => setEditForm({...editForm, comment: e.target.value})} rows={2} className="w-full bg-bg-sidebar border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright outline-none focus:border-blue-500/50 resize-none" />
                       </div>
                       <div className="flex gap-2 mt-3">
                         <button onClick={() => setEditMode(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-2 rounded-xl transition-all text-xs">Cancel</button>
                         <button onClick={handleSaveEdit} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl flex items-center justify-center gap-2 transition-all text-xs">
                           <Check size={14} /> Save
                         </button>
                       </div>
                     </div>
                   ) : (
                     <>
                       <div className="grid grid-cols-2 gap-3">
                          <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10 text-center">
                             <div className="text-[10px] text-emerald-500 uppercase mb-1 font-bold">Horse License</div>
                             <div className="text-sm font-black text-text-bright font-mono">{selectedVehicle.horse || 'N/A'}</div>
                          </div>
                          <div className="bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 text-center">
                             <div className="text-[10px] text-blue-400 uppercase mb-1 font-bold">Trailer License</div>
                             <div className="text-sm font-black text-text-bright font-mono">{selectedVehicle.trailer || 'N/A'}</div>
                          </div>
                       </div>

                       <div className="grid grid-cols-2 gap-3 mt-4">
                           <div className="bg-bg-sidebar p-4 rounded-xl border border-border-subtle flex flex-col items-center justify-center">
                             <Route size={20} className="text-text-muted mb-2" />
                             <div className="text-2xl font-black text-text-bright font-mono">{selectedVehicle.trips_made || 0}</div>
                             <div className="text-[10px] text-text-muted uppercase font-bold mt-1 text-center">Total Trips Made</div>
                          </div>
                          <div className="bg-bg-sidebar p-4 rounded-xl border border-border-subtle flex flex-col items-center justify-center">
                             <Hash size={20} className="text-text-muted mb-2" />
                             <div className="text-2xl font-black text-text-bright font-mono">{selectedVehicle.offloads_materials || 0}</div>
                             <div className="text-[10px] text-text-muted uppercase font-bold mt-1 text-center">Materials Offloaded</div>
                          </div>
                       </div>

                       {selectedVehicle.last_maintenance && (
                         <div className="bg-bg-sidebar p-3 rounded-xl border border-border-subtle flex items-center gap-2">
                           <Wrench size={14} className="text-text-muted shrink-0" />
                           <div className="text-[10px] text-text-muted">
                             <span className="font-bold text-text-bright">Last Maintenance:</span> {selectedVehicle.last_maintenance}
                             {selectedVehicle.expected_date && <span className="ml-2">| <span className="font-bold text-text-bright">Expected:</span> {selectedVehicle.expected_date}</span>}
                           </div>
                         </div>
                       )}
                     </>
                   )}
                </div>

                {/* Service History Button */}
                <div className="pt-4 mt-6 border-t border-border-subtle space-y-3">
                   {isTruckerOrAdmin && (
                     <button onClick={() => {
                       setNominationForm({
                         loadingPoint: 'BOFFAR',
                         destination: 'GLOBALCORE',
                         cargo: 'BUILDING MATERIALS'
                       });
                       setIsNominationModalOpen(true);
                     }} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer font-sans">
                       <ClipboardList size={16} /> Nominate Free Truck
                     </button>
                   )}
                  <button onClick={() => setShowHistory(true)} className="w-full bg-text-bright text-bg-base font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all">
                     <History size={16} /> View Complete Service History
                  </button>
                  <button onClick={() => setShowRouteHistory(true)} className="w-full bg-blue-600/20 text-blue-400 border border-blue-500/30 font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-600/30 transition-all">
                     <Route size={16} /> View Route History
                  </button>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Service History Modal */}
      {showHistory && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Wrench size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">Service History</h2>
                  <p className="text-[10px] text-gray-400 font-mono">Workshop records for {selectedVehicle.id}</p>
                </div>
              </div>
              <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {!serviceHistory ? (
                <div className="flex items-center justify-center h-40"><Loader2 className="animate-spin text-gray-500" /></div>
              ) : serviceHistory.length === 0 ? (
                <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                  No service records found for this vehicle.
                </div>
              ) : (
                <div className="space-y-3">
                  {serviceHistory.map((log: any) => (
                    <div key={log.id} className="bg-[#0E0E11] border border-white/5 rounded-2xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-mono text-gray-500">{log.date_entered || 'Unknown date'}</span>
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[9px] border font-bold uppercase",
                          log.status === 'Completed' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                          log.status === 'In Workshop' ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                          "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        )}>{log.status || 'Unknown'}</span>
                      </div>
                      <div className="space-y-2">
                        {log.condition && (
                          <div><span className="text-[10px] font-bold text-gray-400 uppercase">Condition:</span> <span className="text-xs text-white">{log.condition}</span></div>
                        )}
                        {log.problem && (
                          <div><span className="text-[10px] font-bold text-gray-400 uppercase">Problem:</span> <span className="text-xs text-white">{log.problem}</span></div>
                        )}
                        {log.time_to_fix && (
                          <div><span className="text-[10px] font-bold text-gray-400 uppercase">Time to fix:</span> <span className="text-xs text-white">{log.time_to_fix}</span></div>
                        )}
                        {log.breakdown_count > 0 && (
                          <div><span className="text-[10px] font-bold text-gray-400 uppercase">Breakdown count:</span> <span className="text-xs text-red-400 font-bold">{log.breakdown_count}</span></div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Route History Modal */}
      {showRouteHistory && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                  <Route size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">Route History</h2>
                  <p className="text-[10px] text-gray-400 font-mono">Tracking logs for {selectedVehicle.id}</p>
                </div>
              </div>
              <button onClick={() => setShowRouteHistory(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition"><X size={20} /></button>
            </div>

            {/* Date Filter */}
            <div className="px-6 py-4 border-b border-white/5 flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-gray-400" />
                <label className="text-[10px] uppercase font-bold text-gray-400">From</label>
                <input
                  type="date"
                  value={routeDateFrom}
                  onChange={e => setRouteDateFrom(e.target.value)}
                  className="bg-[#0E0E11] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-blue-500/50"
                />
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-gray-400" />
                <label className="text-[10px] uppercase font-bold text-gray-400">To</label>
                <input
                  type="date"
                  value={routeDateTo}
                  onChange={e => setRouteDateTo(e.target.value)}
                  className="bg-[#0E0E11] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-blue-500/50"
                />
              </div>
              <span className="text-[10px] text-gray-500 font-mono ml-auto">
                {routeHistory?.length || 0} record{(routeHistory?.length || 0) !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingRouteHistory ? (
                <div className="flex items-center justify-center h-40"><Loader2 className="animate-spin text-gray-500" /></div>
              ) : !routeHistory || routeHistory.length === 0 ? (
                <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                  No route history found for this vehicle in the selected period.
                </div>
              ) : (
                <div className="space-y-2">
                  {routeHistory.map((log: any) => (
                    <div key={log.id} className="bg-[#0E0E11] border border-white/5 rounded-2xl p-4 flex items-start gap-4">
                      <div className="w-20 shrink-0 text-center">
                        <div className="text-[9px] font-mono text-gray-500">
                          {new Date(log.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                        </div>
                        <div className="text-[9px] font-mono text-gray-600">
                          {new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <div className="w-2 h-2 mt-1.5 rounded-full shrink-0 bg-blue-500/60" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {log.location && (
                            <span className="text-xs font-bold text-white">{log.location}</span>
                          )}
                          {log.status && (
                            <span className={cn(
                              "px-2 py-0.5 rounded-full text-[9px] border font-bold",
                              log.status === 'Enroute to Yard' ? "text-blue-400 border-blue-500/20 bg-blue-500/10" :
                              log.status === 'Enroute to Mine' ? "text-emerald-400 border-emerald-500/20 bg-emerald-500/10" :
                              log.status === 'Offloaded' ? "text-teal-400 border-teal-500/20 bg-teal-500/10" :
                              log.status === 'In the Yard' ? "text-indigo-400 border-indigo-500/20 bg-indigo-500/10" :
                               log.status === 'Breakdown' ? "text-red-400 border-red-500/20 bg-red-500/10" :
                               log.status === 'Out of Fuel' ? "text-orange-400 border-orange-500/20 bg-orange-500/10" :
                               "text-amber-400 border-amber-500/20 bg-amber-500/10"
                            )}>{log.status}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500">
                          {log.driver && <span>Driver: {log.driver}</span>}
                          {log.comment && <span className="truncate">{log.comment}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Truck Modal */}
      {showAddTruck && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Truck size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">Add New Truck</h2>
                  <p className="text-[10px] text-gray-400 font-mono">Register a new fleet vehicle</p>
                </div>
              </div>
              <button onClick={() => setShowAddTruck(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition"><X size={20} /></button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleAddTruck(); }} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Vehicle ID *</label>
                <input required type="text" value={addTruckForm.id} onChange={e => setAddTruckForm({...addTruckForm, id: e.target.value})} placeholder="e.g. H070" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors font-mono uppercase" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Horse License</label>
                  <input type="text" value={addTruckForm.horse} onChange={e => setAddTruckForm({...addTruckForm, horse: e.target.value})} placeholder="CAC000ZM" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors font-mono uppercase" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Trailer License</label>
                  <input type="text" value={addTruckForm.trailer} onChange={e => setAddTruckForm({...addTruckForm, trailer: e.target.value})} placeholder="BCE0000ZM" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors font-mono uppercase" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Driver Name</label>
                  <input type="text" value={addTruckForm.driver} onChange={e => setAddTruckForm({...addTruckForm, driver: e.target.value})} placeholder="Driver name" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Driver Phone</label>
                  <input type="text" value={addTruckForm.driver_phone} onChange={e => setAddTruckForm({...addTruckForm, driver_phone: e.target.value})} placeholder="+260 XX XXX XXXX" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Location</label>
                <input type="text" value={addTruckForm.location} onChange={e => setAddTruckForm({...addTruckForm, location: e.target.value})} placeholder="Current location" className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" />
              </div>
              <div className="flex gap-4 pt-2">
                <button type="button" onClick={() => setShowAddTruck(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-all text-xs cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all text-xs cursor-pointer">
                  <Plus size={14} /> Add Truck
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Nomination Modal */}
      {isNominationModalOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <ClipboardList size={18} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">Nominate Truck</h2>
                  <p className="text-[10px] text-gray-400 font-mono">Nominate unit {selectedVehicle.id} to a destination</p>
                </div>
              </div>
              <button onClick={() => setIsNominationModalOpen(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition"><X size={20} /></button>
            </div>
            <form onSubmit={handleNominateSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs bg-[#111114] p-3 rounded-xl border border-white/5">
                <div>
                  <span className="text-[9px] uppercase font-bold text-gray-500 block mb-0.5">Driver</span>
                  <span className="font-bold text-white uppercase">{selectedVehicle.driver || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-gray-500 block mb-0.5">Horse / Trailer</span>
                  <span className="font-bold text-white font-mono uppercase">{selectedVehicle.horse || 'N/A'} / {selectedVehicle.trailer || 'N/A'}</span>
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Loading Point *</label>
                <select
                  value={nominationForm.loadingPoint}
                  onChange={e => setNominationForm({...nominationForm, loadingPoint: e.target.value})}
                  className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-emerald-500/50 outline-none transition-colors cursor-pointer uppercase font-bold"
                >
                  {["BOFFAR", "MAAMBA", "KAFUE", "LUSAKA", "PEMBA", "CHOMA"].map(loc => (
                    <option key={loc} value={loc} className="bg-[#121215]">{loc}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Destination *</label>
                <input
                  required
                  type="text"
                  value={nominationForm.destination}
                  onChange={e => setNominationForm({...nominationForm, destination: e.target.value})}
                  placeholder="e.g. GLOBALCORE"
                  className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-emerald-500/50 outline-none transition-colors uppercase font-bold animate-none"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Cargo *</label>
                <input
                  required
                  type="text"
                  value={nominationForm.cargo}
                  onChange={e => setNominationForm({...nominationForm, cargo: e.target.value})}
                  placeholder="e.g. BUILDING MATERIALS"
                  className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-emerald-500/50 outline-none transition-colors uppercase font-bold animate-none"
                />
              </div>
              <div className="flex gap-4 pt-2">
                <button type="button" onClick={() => setIsNominationModalOpen(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-all text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={nominateMutation.isPending} className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all text-xs cursor-pointer">
                  {nominateMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <ClipboardList size={14} />} Nominate Truck
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK SUPERVISOR ASSIGNMENT BAR */}
      {isAdmin && bulkSelectedVehicles.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#18181B] border-t border-white/10 px-6 py-4 flex items-center gap-4 shadow-2xl animate-in slide-in-from-bottom-4 duration-300" style={{ marginLeft: 'var(--sidebar-width, 0px)' }}>
          <div className="flex items-center gap-2">
            <div className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-xs font-bold font-mono">{bulkSelectedVehicles.size}</div>
            <span className="text-xs text-text-muted">vehicle{bulkSelectedVehicles.size > 1 ? 's' : ''} selected</span>
          </div>
          <div className="flex-1 flex items-center gap-3">
            <select value={bulkSupervisorId} onChange={e => setBulkSupervisorId(e.target.value)} className="bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none cursor-pointer max-w-[300px]">
              <option value="">-- Select Supervisor --</option>
              {profiles?.map((p: any) => (
                <option key={p.id} value={p.id}>{p.full_name} ({p.department})</option>
              ))}
            </select>
            <button onClick={handleBulkAssignSupervisor} disabled={!bulkSupervisorId} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2">
              <Link2 size={14} /> Assign Supervisor
            </button>
          </div>
          <button onClick={() => { setBulkSelectedVehicles(new Set()); setBulkSupervisorId(''); }} className="text-text-muted hover:text-white text-xs font-bold px-3 py-2.5 cursor-pointer">Clear</button>
        </div>
      )}
    </main>
  );
}
