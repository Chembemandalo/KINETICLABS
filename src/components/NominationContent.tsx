import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { Loader2, Search, Check, X, Trash2, ClipboardList, RefreshCw, Plus, Save } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const loadingPointOptions = [
  "Boffar",
  "Tainyu Quarry, Chilanga",
  "Sinoma",
  "Block Tech",
  "MMI",
  "Yard"
];

const destinationOptions = [
  "Globalcore Energy",
  "Ziquan Energy",
  "Boffar",
  "Tainyu Quarry, Chilanga",
  "Sinoma",
  "Block Tech",
  "MMI",
  "Yard"
];

const districtOptions = [
  "Maamba",
  "Chilanga",
  "Lusaka",
  "Kafue",
  "Mazabuka",
  "Choma",
  "Pemba",
  "Monze"
];

const locationOptions = [
  "Kayuni",
  "Yard",
  "Kafue Junction",
  "Lusaka Bypass",
  "Mazabuka Junction",
  "Chikankanta",
  "Maamba Mine",
  "Urea Plant",
  "Marcopolo",
  "Mazabuka Hub",
  "Central Workshop",
  "Chikwe",
  "Mwemba",
  "Pemba",
  "Choma",
  "Chilanga",
  "ZAF",
  "Bakoka",
  "Standby"
];

const emptyNomination = {
  vehicle_id: '',
  driver_name: '',
  horse_no: '',
  trailer_no: '',
  nrc_no: '',
  contact: '',
  cargo: '',
  tonnage: '',
  customer: '',
  loading_point: '',
  destination: '',
  district: '',
  location: '',
  mileage: '',
  so_date: '',
  sales_order_1: '',
  fuel_ltrs_1: '',
  cash_1: '',
  sales_order_2: '',
  fuel_ltrs_2: '',
  cash_2: '',
};

const MIN_VISIBLE_ROWS = 20;

export function NominationContent() {
  const queryClient = useQueryClient();
  const authUser = getAuthUser();
  const role = authUser?.role || 'officer';

  const [searchQuery, setSearchQuery] = useState('');
  const [editingCell, setEditingCell] = useState<{ id: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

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

  const hasAccess = role === 'admin' ||
                    profile?.system_role === 'ADMIN' ||
                    profile?.department === 'Operations' ||
                    profile?.department === 'Dispatch';

  const { data: nominations, isLoading: loadingNoms, refetch } = useQuery({
    queryKey: ['nominationsData'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nominations')
        .select('*')
        .eq('status', 'PENDING')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    }
  });

  const { data: vehicles } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('id, driver, driver_nrc, driver_phone, horse, trailer, location, mileage').order('id', { ascending: true });
      if (error) throw error;
      return data || [];
    }
  });

  const updateNominationMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: string }) => {
      let updatePayload: any = { [field]: value };

      if (field === 'vehicle_id') {
        const cleanVal = value.toUpperCase().trim();
        let vehicle = vehicles?.find((v: any) => v.id.toUpperCase() === cleanVal);
        if (!vehicle && !cleanVal.startsWith('H')) {
          vehicle = vehicles?.find((v: any) => v.id.toUpperCase() === 'H' + cleanVal);
        }
        if (!vehicle) {
          throw new Error(`Vehicle "${value}" not found in database.`);
        }
        updatePayload = {
          vehicle_id: vehicle.id,
          driver_name: vehicle.driver || null,
          horse_no: vehicle.horse || null,
          trailer_no: vehicle.trailer || null,
          nrc_no: vehicle.driver_nrc || null,
          contact: vehicle.driver_phone || null,
          location: vehicle.location || null,
          mileage: vehicle.mileage != null ? String(vehicle.mileage) : null
        };
      }

      const { error } = await supabase
        .from('nominations')
        .update(updatePayload)
        .eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
      setEditingCell(null);
    },
    onError: (err: any) => {
      alert(`Error updating cell: ${err.message}`);
    }
  });

  const addNominationMutation = useMutation({
    mutationFn: async (nom: typeof emptyNomination) => {
      const { error } = await supabase
        .from('nominations')
        .insert([{
          vehicle_id: nom.vehicle_id,
          driver_name: nom.driver_name || null,
          horse_no: nom.horse_no || null,
          trailer_no: nom.trailer_no || null,
          nrc_no: nom.nrc_no || null,
          contact: nom.contact || null,
          cargo: nom.cargo || null,
          tonnage: nom.tonnage || null,
          customer: nom.customer || null,
          loading_point: nom.loading_point || null,
          destination: nom.destination || null,
          district: nom.district || null,
          location: nom.location || null,
          mileage: nom.mileage || null,
          so_date: nom.so_date || null,
          sales_order_1: nom.sales_order_1 || null,
          fuel_ltrs_1: nom.fuel_ltrs_1 || null,
          cash_1: nom.cash_1 || null,
          sales_order_2: nom.sales_order_2 || null,
          fuel_ltrs_2: nom.fuel_ltrs_2 || null,
          cash_2: nom.cash_2 || null,
          date: new Date().toLocaleDateString('en-GB'),
          status: 'PENDING',
          created_by: authUser?.id || null,
        }]);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
      alert('Nomination added successfully!');
    },
    onError: (err: any) => {
      alert(`Error adding nomination: ${err.message}`);
    }
  });

  const approveNominationMutation = useMutation({
    mutationFn: async (nom: any) => {
      const { error: vError } = await supabase
        .from('vehicles')
        .update({
          status: 'Loading',
          location: nom.loading_point || 'Yard',
          comment: `NOMINATED TO ${nom.destination || 'N/A'} FOR ${nom.cargo || 'N/A'}`,
          offload_location: nom.destination || ''
        })
        .eq('id', nom.vehicle_id);
      if (vError) throw vError;

      await supabase.from('tracking_logs').insert([{
        vehicle_id: nom.vehicle_id,
        driver: nom.driver_name || 'N/A',
        location: nom.loading_point || 'Yard',
        status: 'Loading',
        comment: `Nomination approved for ${nom.destination || 'N/A'} (${nom.cargo || 'N/A'})`,
        timestamp: new Date().toISOString()
      }]);

      const { error: nomError } = await supabase
        .from('nominations')
        .update({ status: 'APPROVED' })
        .eq('id', nom.id);
      if (nomError) throw nomError;

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
      alert("Nomination approved successfully! Vehicle status updated to 'Loading'.");
    },
    onError: (err: any) => {
      alert(`Error approving nomination: ${err.message}`);
    }
  });

  const deleteNominationMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('nominations')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
      alert("Nomination deleted.");
    },
    onError: (err: any) => {
      alert(`Error deleting nomination: ${err.message}`);
    }
  });

  const handleCellBlur = (id: string, field: string) => {
    updateNominationMutation.mutate({ id, field, value: editValue });
  };

  const handleCellKeyDown = (e: React.KeyboardEvent, id: string, field: string) => {
    if (e.key === 'Enter') {
      handleCellBlur(id, field);
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  };

  const startEditCell = (id: string, field: string, currentValue: string) => {
    setEditingCell({ id, field });
    setEditValue(currentValue || '');
  };

  if (!hasAccess) {
    return (
      <main className="flex-1 flex items-center justify-center bg-bg-base text-text-muted font-sans p-8">
        <div className="text-center space-y-4 max-w-md bg-bg-sidebar border border-border-subtle p-8 rounded-3xl">
          <ClipboardList size={48} className="mx-auto text-red-500/50" />
          <h2 className="text-lg font-bold text-text-bright uppercase">Access Denied</h2>
          <p className="text-xs">
            This module is restricted. Only administrators, operations staff, and dispatch accounts are authorized to manage vehicle nominations.
          </p>
        </div>
      </main>
    );
  }

  const filtered = (nominations || []).filter((nom: any) => {
    const q = searchQuery.toLowerCase();
    return !q ||
      nom.vehicle_id.toLowerCase().includes(q) ||
      (nom.driver_name && nom.driver_name.toLowerCase().includes(q)) ||
      (nom.loading_point && nom.loading_point.toLowerCase().includes(q)) ||
      (nom.destination && nom.destination.toLowerCase().includes(q)) ||
      (nom.cargo && nom.cargo.toLowerCase().includes(q)) ||
      (nom.customer && nom.customer.toLowerCase().includes(q));
  });

  const grouped: Record<string, any[]> = {};
  filtered.forEach(nom => {
    const groupName = (nom.loading_point || 'UNASSIGNED').toUpperCase();
    if (!grouped[groupName]) {
      grouped[groupName] = [];
    }
    grouped[groupName].push(nom);
  });

  const activeDate = new Date().toLocaleDateString('en-US');

  const excelFields = [
    'sn', 'date', 'vehicle_id', 'driver_name', 'horse_no', 'trailer_no',
    'nrc_no', 'contact', 'cargo', 'tonnage', 'customer', 'loading_point',
    'destination', 'district', 'location', 'mileage', 'so_date',
    'sales_order_1', 'fuel_ltrs_1', 'cash_1', 'sales_order_2', 'fuel_ltrs_2', 'cash_2', 'operations'
  ];

  const totalCount = filtered.length;
  const emptyRows = Math.max(0, MIN_VISIBLE_ROWS - totalCount);

  const handleNewRowSubmit = async (rowId: string) => {
    const value = editValue.trim();
    if (!value) {
      setEditingCell(null);
      return;
    }

    const cleanVal = value.toUpperCase();
    let vehicle = vehicles?.find((v: any) => v.id.toUpperCase() === cleanVal);
    if (!vehicle && !cleanVal.startsWith('H')) {
      vehicle = vehicles?.find((v: any) => v.id.toUpperCase() === 'H' + cleanVal);
    }

    if (!vehicle) {
      alert(`Vehicle "${value}" not found in fleet database. Please enter a valid fleet number (e.g. H269).`);
      setEditingCell(null);
      return;
    }

    // Auto-populate nomination
    const newNom = {
      vehicle_id: vehicle.id,
      driver_name: vehicle.driver || null,
      horse_no: vehicle.horse || null,
      trailer_no: vehicle.trailer || null,
      nrc_no: vehicle.driver_nrc || null,
      contact: vehicle.driver_phone || null,
      location: vehicle.location || null,
      mileage: vehicle.mileage != null ? String(vehicle.mileage) : null,
      date: new Date().toLocaleDateString('en-GB'),
      status: 'PENDING',
      created_by: authUser?.id || null,
      cargo: null,
      tonnage: null,
      customer: null,
      loading_point: null,
      destination: null,
      district: null,
      so_date: null,
      sales_order_1: null,
      fuel_ltrs_1: null,
      cash_1: null,
      sales_order_2: null,
      fuel_ltrs_2: null,
      cash_2: null
    };

    setEditingCell(null);
    addNominationMutation.mutate(newNom);
  };

  const renderEmptyRow = (i: number, rowIdx: number) => {
    const rowId = `new-row-${i}`;
    const isEditing = editingCell?.id === rowId && editingCell?.field === 'vehicle_id';
    return (
      <tr key={rowId} className="h-8 bg-white hover:bg-emerald-50/10 text-gray-800 transition-colors">
        <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono select-none">{rowIdx}</td>
        <td className="border border-gray-300 text-center font-mono text-gray-400">—</td>
        <td className="border border-gray-300 text-center font-mono text-gray-400 bg-gray-50/30">—</td>
        <td 
          onClick={() => {
            setEditingCell({ id: rowId, field: 'vehicle_id' });
            setEditValue('');
          }}
          className="border border-gray-300 p-0 text-center font-black text-gray-900 font-mono bg-amber-500/5 cursor-pointer hover:bg-yellow-50 min-w-[60px]"
        >
          {isEditing ? (
            <input
              autoFocus
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              onBlur={() => handleNewRowSubmit(rowId)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  handleNewRowSubmit(rowId);
                } else if (e.key === 'Escape') {
                  setEditingCell(null);
                }
              }}
              className="w-full h-full border-none bg-yellow-100 outline-none uppercase font-bold text-[11px] py-1.5 px-1"
              placeholder="Type H No."
            />
          ) : (
            <span className="text-gray-400 font-normal italic">click to add</span>
          )}
        </td>
        {Array.from({ length: 20 }).map((_, colIdx) => (
          <td key={colIdx} className="border border-gray-300 text-center font-mono text-gray-400">—</td>
        ))}
        <td className="border border-gray-300 text-center font-mono text-gray-400 bg-gray-50/50">—</td>
      </tr>
    );
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base text-text-base overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 py-4 border-b border-border-subtle bg-bg-sidebar shrink-0 flex items-center justify-between">
        <div>
          <div className="flex items-center text-sm font-medium text-text-muted mb-1">
            <span>Kinetic Labs</span>
            <span className="mx-2">/</span>
            <span className="text-text-bright font-bold">Nomination Grid Registry</span>
          </div>
          <h1 className="text-lg font-bold text-text-bright tracking-tight uppercase">Active Vehicle Nomination Board</h1>
          <p className="text-[10px] text-text-muted mt-0.5">{totalCount} active nomination{totalCount !== 1 ? 's' : ''} pending dispatch</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex items-center w-[250px]">
            <Search size={14} className="absolute left-3 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search nomination fields..."
              className="w-full bg-bg-surface border border-border-subtle rounded-xl py-2 pl-9 pr-4 text-xs text-text-bright focus:border-border-subtle outline-none"
            />
          </div>
          <button
            onClick={() => refetch()}
            className="p-2 bg-bg-surface border border-border-subtle hover:bg-border-subtle/50 text-text-bright rounded-xl transition"
            title="Refresh Grid"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </header>

      {/* Spreadsheet grid container — fills remaining height */}
      <div className="flex-1 overflow-hidden p-4 flex flex-col min-h-0 bg-bg-base/40">
        <div className="w-full bg-white text-black shadow-2xl rounded-lg overflow-hidden border border-gray-300 flex flex-col flex-1 min-h-0">
          
          {/* Excel Menu Bar */}
          <div className="px-4 py-1.5 bg-[#f3f3f3] border-b border-gray-300 flex items-center justify-between select-none text-[11px] font-mono text-gray-600 shrink-0">
            <div className="flex gap-4">
              <span className="font-bold text-gray-800">FILE</span>
              <span>EDIT</span>
              <span>VIEW</span>
              <span>INSERT</span>
              <span>FORMAT</span>
              <span>DATA</span>
              <span>TOOLS</span>
            </div>
            <div className="font-bold text-[#107c41]">Excel View Mode</div>
          </div>

          {/* Excel Formula Bar */}
          <div className="px-4 py-1 bg-white border-b border-gray-200 flex items-center gap-2 select-none text-[11px] font-mono shrink-0">
            <div className="bg-gray-100 border border-gray-300 px-2 py-0.5 font-bold text-gray-600 min-w-[35px] text-center">
              {editingCell ? `${String.fromCharCode(65 + excelFields.indexOf(editingCell.field))}${nominations?.findIndex((x: any) => x.id === editingCell.id) + 3}` : 'A1'}
            </div>
            <div className="text-gray-400">fx</div>
            <div className="flex-1 px-2 py-0.5 border border-gray-200 bg-gray-50 text-gray-700 min-h-[18px]">
              {editingCell ? editValue : 'ACTIVE NOMINATIONS REGISTRY'}
            </div>
          </div>

          {/* Scrollable grid area — fills remaining height */}
          <div className="flex-1 overflow-auto bg-gray-100 min-h-0">
            <table className="border-collapse border border-gray-300 text-[11px] font-sans" style={{ width: '2280px' }}>
              
              {/* Column Letter coordinates */}
              <thead className="bg-[#f3f3f3] select-none sticky top-0 z-20">
                <tr className="h-6">
                  <th className="border border-gray-300 w-[40px] text-center text-gray-500 font-bold"></th>
                  <th className="border border-gray-300 w-[50px] text-center text-gray-500 font-bold">A</th>
                  <th className="border border-gray-300 w-[90px] text-center text-gray-500 font-bold">B</th>
                  <th className="border border-gray-300 w-[60px] text-center text-gray-500 font-bold">C</th>
                  <th className="border border-gray-300 w-[150px] text-center text-gray-500 font-bold">D</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">E</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">F</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">G</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">H</th>
                  <th className="border border-gray-300 w-[120px] text-center text-gray-500 font-bold">I</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">J</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">K</th>
                  <th className="border border-gray-300 w-[130px] text-center text-gray-500 font-bold">L</th>
                  <th className="border border-gray-300 w-[150px] text-center text-gray-500 font-bold">M</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">N</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">O</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">P</th>
                  <th className="border border-gray-300 w-[90px] text-center text-gray-500 font-bold">Q</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">R</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">S</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">T</th>
                  <th className="border border-gray-300 w-[100px] text-center text-gray-500 font-bold">U</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">V</th>
                  <th className="border border-gray-300 w-[80px] text-center text-gray-500 font-bold">W</th>
                  <th className="border border-gray-300 w-[120px] text-center text-gray-500 font-bold">X</th>
                </tr>
                <tr className="h-6 bg-white text-black font-bold">
                  <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-bold font-mono">1</td>
                  <td colSpan={24} className="border border-gray-300 px-4 text-left font-serif text-xs tracking-wide uppercase font-black bg-gray-50 text-gray-800">
                    NOMINATED TRUCK DISPATCH MATRIX & TIMELINE — GENERATED DATE: {activeDate}
                  </td>
                </tr>
              </thead>

              <tbody>
                {loadingNoms ? (
                  <tr>
                    <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">2</td>
                    <td colSpan={24} className="border border-gray-300 p-8 text-center text-gray-500">
                      <Loader2 className="animate-spin inline mr-2" /> Querying active nominations from database...
                    </td>
                  </tr>
                ) : (() => {
                  let globalRowIdx = 2;

                  // Build a flat list of rows to render: grouped data + empty filler rows
                  const rows: React.ReactNode[] = [];

                  if (Object.keys(grouped).length === 0) {
                    rows.push(
                      <tr key="empty-state">
                        <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">{globalRowIdx++}</td>
                        <td colSpan={24} className="border border-gray-300 p-12 text-center text-gray-500 italic font-mono uppercase bg-white">
                          No active truck nominations pending dispatch assignment.
                        </td>
                      </tr>
                    );
                    // Fill empty rows to meet minimum
                    for (let i = 0; i < emptyRows - 1; i++) {
                      rows.push(renderEmptyRow(i, globalRowIdx++));
                    }
                  } else {
                    Object.entries(grouped).forEach(([loadingPoint, list]) => {
                      const sectionHeaderRow = globalRowIdx++;
                      rows.push(
                        <React.Fragment key={loadingPoint}>
                          <tr className="h-7 bg-[#d9d9d9] text-gray-800 font-black">
                            <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">{sectionHeaderRow}</td>
                            <td colSpan={24} className="border border-gray-300 px-3 text-left uppercase tracking-wider font-extrabold text-[11px] bg-gray-200">
                              {loadingPoint} LOADING DISPATCH POINT
                            </td>
                          </tr>

                          <tr className="h-6 bg-[#5f7a5f] text-white font-extrabold uppercase text-[10px] text-center">
                            <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">{globalRowIdx++}</td>
                            <td className="border border-gray-300">S/N</td>
                            <td className="border border-gray-300">Date</td>
                            <td className="border border-gray-300">H No.</td>
                            <td className="border border-gray-300 text-left px-2">Driver Name</td>
                            <td className="border border-gray-300">Horse No.</td>
                            <td className="border border-gray-300">Trailer No.</td>
                            <td className="border border-gray-300">NRC No.</td>
                            <td className="border border-gray-300">Phone No.</td>
                            <td className="border border-gray-300 text-left px-2">Product Name</td>
                            <td className="border border-gray-300">TONNAGE</td>
                            <td className="border border-gray-300">Customer</td>
                            <td className="border border-gray-300">Loading Point</td>
                            <td className="border border-gray-300 text-left px-2">Off-loding Point</td>
                            <td className="border border-gray-300">District</td>
                            <td className="border border-gray-300">Location</td>
                            <td className="border border-gray-300">Mileage</td>
                            <td className="border border-gray-300">SO Date</td>
                            <td className="border border-gray-300">Sales order 1</td>
                            <td className="border border-gray-300">Fuel (Ltrs) 1</td>
                            <td className="border border-gray-300">Cash 1</td>
                            <td className="border border-gray-300">Sales order 2</td>
                            <td className="border border-gray-300">Fuel (Ltrs) 2</td>
                            <td className="border border-gray-300">Cash 2</td>
                            <td className="border border-gray-300 bg-[#4e634e]">OPERATIONS</td>
                          </tr>

                          {list.map((nom: any, listIdx: number) => {
                            const itemRow = globalRowIdx++;
                            
                            const renderTextCell = (field: string, val: string, textAlignment: 'center' | 'left' = 'center', textColorClass: string = 'text-gray-800') => {
                              const isEditing = editingCell?.id === nom.id && editingCell?.field === field;
                              return (
                                <td 
                                  onClick={() => startEditCell(nom.id, field, val)}
                                  className={cn(
                                    "border border-gray-300 p-0 text-xs truncate cursor-pointer hover:bg-yellow-50 bg-white font-medium",
                                    textAlignment === 'center' ? 'text-center' : 'text-left px-2',
                                    textColorClass
                                  )}
                                >
                                  {isEditing ? (
                                    <input
                                      autoFocus
                                      value={editValue}
                                      onChange={e => setEditValue(e.target.value)}
                                      onBlur={() => handleCellBlur(nom.id, field)}
                                      onKeyDown={e => handleCellKeyDown(e, nom.id, field)}
                                      className="w-full h-full border-none bg-yellow-100 outline-none uppercase font-bold text-[11px] py-1.5 px-1"
                                    />
                                  ) : (
                                    val || '—'
                                  )}
                                </td>
                              );
                            };

                            const renderSelectCell = (field: string, val: string, optionsList: string[], textAlignment: 'center' | 'left' = 'center', textColorClass: string = 'text-gray-800') => {
                              const isEditing = editingCell?.id === nom.id && editingCell?.field === field;
                              return (
                                <td 
                                  onClick={() => startEditCell(nom.id, field, val)}
                                  className={cn(
                                    "border border-gray-300 p-0 text-xs truncate cursor-pointer hover:bg-yellow-50 bg-white font-bold",
                                    textAlignment === 'center' ? 'text-center' : 'text-left px-2',
                                    textColorClass
                                  )}
                                >
                                  {isEditing ? (
                                    <select
                                      autoFocus
                                      value={editValue}
                                      onChange={e => {
                                        const newVal = e.target.value;
                                        setEditValue(newVal);
                                        updateNominationMutation.mutate({ id: nom.id, field, value: newVal });
                                      }}
                                      onBlur={() => setEditingCell(null)}
                                      className="w-full h-full border-none bg-yellow-100 outline-none uppercase font-bold text-[11px] py-1 cursor-pointer"
                                    >
                                      <option value="">— Select —</option>
                                      {optionsList.map(opt => (
                                        <option key={opt} value={opt}>{opt}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    val || '—'
                                  )}
                                </td>
                              );
                            };

                            return (
                              <tr key={nom.id} className="h-8 bg-white hover:bg-emerald-50/20 text-gray-800 transition-colors">
                                <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-bold font-mono select-none">{itemRow}</td>
                                <td className="border border-gray-300 text-center font-mono text-gray-500">{listIdx + 1}</td>
                                {renderTextCell('date', nom.date)}
                                {renderTextCell('vehicle_id', nom.vehicle_id ? `H${nom.vehicle_id.replace('H', '')}` : '', 'center', 'font-black text-gray-900 font-mono bg-amber-500/5')}
                                {renderTextCell('driver_name', nom.driver_name, 'left', 'text-emerald-900 uppercase font-bold')}
                                {renderTextCell('horse_no', nom.horse_no, 'center', 'font-mono')}
                                {renderTextCell('trailer_no', nom.trailer_no, 'center', 'font-mono')}
                                {renderTextCell('nrc_no', nom.nrc_no, 'center', 'font-mono')}
                                {renderTextCell('contact', nom.contact, 'center', 'font-mono')}
                                {renderTextCell('cargo', nom.cargo, 'left', 'text-gray-700 font-medium')}
                                {renderTextCell('tonnage', nom.tonnage)}
                                {renderTextCell('customer', nom.customer)}
                                {renderSelectCell('loading_point', nom.loading_point, loadingPointOptions, 'center', 'text-teal-700')}
                                {renderSelectCell('destination', nom.destination, destinationOptions, 'left', 'text-blue-900')}
                                {renderSelectCell('district', nom.district, districtOptions)}
                                {renderSelectCell('location', nom.location, locationOptions)}
                                {renderTextCell('mileage', nom.mileage, 'center', 'font-mono')}
                                {renderTextCell('so_date', nom.so_date)}
                                {renderTextCell('sales_order_1', nom.sales_order_1)}
                                {renderTextCell('fuel_ltrs_1', nom.fuel_ltrs_1, 'center', 'font-mono')}
                                {renderTextCell('cash_1', nom.cash_1, 'center', 'font-mono')}
                                {renderTextCell('sales_order_2', nom.sales_order_2)}
                                {renderTextCell('fuel_ltrs_2', nom.fuel_ltrs_2, 'center', 'font-mono')}
                                {renderTextCell('cash_2', nom.cash_2, 'center', 'font-mono')}
                                <td className="border border-gray-300 p-1 text-center bg-gray-50/50">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      onClick={() => {
                                        if (window.confirm(`Approve dispatch for truck H${nom.vehicle_id.replace('H','')}? This will update unit details status to 'Loading'.`)) {
                                          approveNominationMutation.mutate(nom);
                                        }
                                      }}
                                      disabled={approveNominationMutation.isPending}
                                      className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded flex items-center gap-0.5 transition cursor-pointer text-[9px]"
                                      title="Approve & Dispatch"
                                    >
                                      <Check size={10} /> DISPATCH
                                    </button>
                                    <button
                                      onClick={() => {
                                        if (window.confirm(`Delete nomination for H${nom.vehicle_id.replace('H','')}?`)) {
                                          deleteNominationMutation.mutate(nom.id);
                                        }
                                      }}
                                      disabled={deleteNominationMutation.isPending}
                                      className="p-1 text-red-600 hover:bg-red-50 rounded transition cursor-pointer hover:text-red-800"
                                      title="Reject Nomination"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    });

                    // Add empty filler rows so grid always shows at least MIN_VISIBLE_ROWS
                    for (let i = 0; i < emptyRows; i++) {
                      rows.push(renderEmptyRow(i, globalRowIdx++));
                    }
                  }

                  return rows;
                })()}
              </tbody>
            </table>
          </div>

          {/* Status bar */}
          <div className="px-4 py-1 bg-[#f3f3f3] border-t border-gray-300 flex items-center justify-between select-none text-[10px] font-mono text-gray-500 shrink-0">
            <span>Rows: {totalCount} active {emptyRows > 0 ? `+ ${emptyRows} empty` : ''}</span>
            <span>STATUS: PENDING | TOTAL COLUMNS: 24 | GRID: {MIN_VISIBLE_ROWS}+ VISIBLE</span>
          </div>
        </div>
      </div>
    </main>
  );
}
