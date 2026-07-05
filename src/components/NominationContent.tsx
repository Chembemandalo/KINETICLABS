import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { Loader2, Search, Check, X, Trash2, ClipboardList, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function NominationContent() {
  const queryClient = useQueryClient();
  const authUser = getAuthUser();
  const role = authUser?.role || 'officer';

  const [searchQuery, setSearchQuery] = useState('');
  const [editingCell, setEditingCell] = useState<{ id: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  // Fetch current user's profile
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

  // Check visibility access: admin, Operations or Dispatch departments
  const hasAccess = role === 'admin' ||
                    profile?.system_role === 'ADMIN' ||
                    profile?.department === 'Operations' ||
                    profile?.department === 'Dispatch';

  // Fetch nominations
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

  // Mutations
  const updateNominationMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: string }) => {
      const dbField = field === 'loadingPoint' ? 'loading_point' : field;
      const { error } = await supabase
        .from('nominations')
        .update({ [dbField]: value })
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

  const approveNominationMutation = useMutation({
    mutationFn: async (nom: any) => {
      // 1. Update vehicle status to "Loading" and sync destination/location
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

      // 2. Log movement update
      await supabase.from('tracking_logs').insert([{
        vehicle_id: nom.vehicle_id,
        driver: nom.driver_name || 'N/A',
        location: nom.loading_point || 'Yard',
        status: 'Loading',
        comment: `Nomination approved for ${nom.destination || 'N/A'} (${nom.cargo || 'N/A'})`,
        timestamp: new Date().toISOString()
      }]);

      // 3. Mark nomination as APPROVED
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
    if (editValue.trim() !== '') {
      updateNominationMutation.mutate({ id, field, value: editValue.trim() });
    } else {
      setEditingCell(null);
    }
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

  // Filter nominations by query
  const filtered = (nominations || []).filter((nom: any) => {
    const q = searchQuery.toLowerCase();
    return !q ||
      nom.vehicle_id.toLowerCase().includes(q) ||
      (nom.driver_name && nom.driver_name.toLowerCase().includes(q)) ||
      (nom.loading_point && nom.loading_point.toLowerCase().includes(q)) ||
      (nom.destination && nom.destination.toLowerCase().includes(q)) ||
      (nom.cargo && nom.cargo.toLowerCase().includes(q));
  });

  // Group by Loading Point
  const grouped: Record<string, any[]> = {};
  filtered.forEach(nom => {
    const groupName = (nom.loading_point || 'UNASSIGNED').toUpperCase();
    if (!grouped[groupName]) {
      grouped[groupName] = [];
    }
    grouped[groupName].push(nom);
  });

  const activeDate = new Date().toLocaleDateString('en-US');

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base text-text-base overflow-hidden font-sans">
      {/* Header */}
      <header className="px-6 py-5 border-b border-border-subtle bg-bg-sidebar shrink-0 flex items-center justify-between">
        <div>
          <div className="flex items-center text-sm font-medium text-text-muted mb-1">
            <span>Kinetic Labs</span>
            <span className="mx-2">/</span>
            <span className="text-text-bright font-bold">Nomination Grid Registry</span>
          </div>
          <h1 className="text-lg font-bold text-text-bright tracking-tight uppercase">Active Vehicle Nomination Board</h1>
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

      {/* Spreadsheet grid container */}
      <div className="flex-1 overflow-auto p-6 flex flex-col min-h-0 bg-bg-base/40">
        <div className="w-full max-w-[1400px] mx-auto bg-white text-black shadow-2xl rounded-lg overflow-hidden border border-gray-300 flex flex-col min-h-0">
          
          {/* Excel Menu Bar */}
          <div className="px-4 py-2 bg-[#f3f3f3] border-b border-gray-300 flex items-center justify-between select-none text-[11px] font-mono text-gray-600 shrink-0">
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
          <div className="px-4 py-1.5 bg-white border-b border-gray-200 flex items-center gap-2 select-none text-[11px] font-mono shrink-0">
            <div className="bg-gray-100 border border-gray-300 px-2 py-0.5 font-bold text-gray-600 min-w-[35px] text-center">
              {editingCell ? `${String.fromCharCode(65 + ['sn', 'fleet', 'driver', 'horse', 'trailer', 'contact', 'loadingPoint', 'destination', 'cargo'].indexOf(editingCell.field))}${nominations?.findIndex((x: any) => x.id === editingCell.id) + 3}` : 'A1'}
            </div>
            <div className="text-gray-400">fx</div>
            <div className="flex-1 px-2 py-0.5 border border-gray-200 bg-gray-50 text-gray-700 min-h-[18px]">
              {editingCell ? editValue : 'ACTIVE NOMINATIONS REGISTRY'}
            </div>
          </div>

          {/* Scrollable grid area */}
          <div className="flex-1 overflow-auto bg-gray-100">
            <table className="w-full border-collapse border border-gray-300 text-[11px] font-sans table-fixed">
              
              {/* Column Letter coordinates */}
              <thead className="bg-[#f3f3f3] select-none sticky top-0 z-20">
                <tr className="h-6">
                  <th className="border border-gray-300 w-[40px] text-center text-gray-500 font-bold"></th>
                  <th className="border border-gray-300 w-[50px] text-center text-gray-500 font-bold">A</th>
                  <th className="border border-gray-300 w-[90px] text-center text-gray-500 font-bold">B</th>
                  <th className="border border-gray-300 w-[180px] text-center text-gray-500 font-bold">C</th>
                  <th className="border border-gray-300 w-[110px] text-center text-gray-500 font-bold">D</th>
                  <th className="border border-gray-300 w-[110px] text-center text-gray-500 font-bold">E</th>
                  <th className="border border-gray-300 w-[110px] text-center text-gray-500 font-bold">F</th>
                  <th className="border border-gray-300 w-[110px] text-center text-gray-500 font-bold">G</th>
                  <th className="border border-gray-300 w-[150px] text-center text-gray-500 font-bold">H</th>
                  <th className="border border-gray-300 w-[180px] text-center text-gray-500 font-bold">I</th>
                  <th className="border border-gray-300 w-[130px] text-center text-gray-500 font-bold">J</th>
                </tr>
                <tr className="h-6 bg-white text-black font-bold">
                  <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-bold font-mono">1</td>
                  <td colSpan={10} className="border border-gray-300 px-4 text-left font-serif text-xs tracking-wide uppercase font-black bg-gray-50 text-gray-800">
                    NOMINATED TRUCK DISPATCH MATRIX & TIMELINE — GENERATED DATE: {activeDate}
                  </td>
                </tr>
              </thead>

              <tbody>
                {loadingNoms ? (
                  <tr>
                    <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">2</td>
                    <td colSpan={10} className="border border-gray-300 p-8 text-center text-gray-500">
                      <Loader2 className="animate-spin inline mr-2" /> Querying active nominations from database...
                    </td>
                  </tr>
                ) : Object.keys(grouped).length === 0 ? (
                  <tr>
                    <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">2</td>
                    <td colSpan={10} className="border border-gray-300 p-12 text-center text-gray-500 italic font-mono uppercase bg-white">
                      No active truck nominations pending dispatch assignment.
                    </td>
                  </tr>
                ) : (() => {
                  let globalRowIdx = 2;
                  return Object.entries(grouped).map(([loadingPoint, list]) => {
                    const sectionHeaderRow = globalRowIdx++;
                    return (
                      <React.Fragment key={loadingPoint}>
                        {/* Section Group Header */}
                        <tr className="h-7 bg-[#d9d9d9] text-gray-800 font-black">
                          <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">{sectionHeaderRow}</td>
                          <td colSpan={10} className="border border-gray-300 px-3 text-left uppercase tracking-wider font-extrabold text-[11px] bg-gray-200">
                            {loadingPoint} LOADING DISPATCH POINT
                          </td>
                        </tr>

                        {/* Column Headers */}
                        <tr className="h-6 bg-[#5f7a5f] text-white font-extrabold uppercase text-[10px] text-center">
                          <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-mono">{globalRowIdx++}</td>
                          <td className="border border-gray-300">S/N</td>
                          <td className="border border-gray-300">FLEET NO</td>
                          <td className="border border-gray-300 text-left px-2">DRIVER NAME</td>
                          <td className="border border-gray-300">HORSE NO</td>
                          <td className="border border-gray-300">TRAILER NO</td>
                          <td className="border border-gray-300">CONTACT</td>
                          <td className="border border-gray-300">LOADING POINT</td>
                          <td className="border border-gray-300 text-left px-2">DESTINATION</td>
                          <td className="border border-gray-300 text-left px-2">CARGO</td>
                          <td className="border border-gray-300 bg-[#4e634e]">OPERATIONS</td>
                        </tr>

                        {/* List Items */}
                        {list.map((nom: any, listIdx: number) => {
                          const itemRow = globalRowIdx++;
                          return (
                            <tr key={nom.id} className="h-8 bg-white hover:bg-emerald-50/20 text-gray-800 transition-colors">
                              {/* Row Index coordinate */}
                              <td className="border border-gray-300 bg-[#f3f3f3] text-center text-gray-500 font-bold font-mono select-none">{itemRow}</td>
                              
                              {/* A: S/N */}
                              <td className="border border-gray-300 text-center font-mono text-gray-500">{listIdx + 1}</td>
                              
                              {/* B: FLEET NO */}
                              <td className="border border-gray-300 text-center font-black text-gray-900 font-mono bg-amber-500/5">
                                H{nom.vehicle_id.replace('H', '')}
                              </td>
                              
                              {/* C: DRIVER NAME */}
                              <td className="border border-gray-300 px-2 text-left uppercase font-bold text-emerald-900 truncate">
                                {nom.driver_name}
                              </td>
                              
                              {/* D: HORSE NO */}
                              <td className="border border-gray-300 text-center font-mono uppercase truncate">{nom.horse_no}</td>
                              
                              {/* E: TRAILER NO */}
                              <td className="border border-gray-300 text-center font-mono uppercase truncate">{nom.trailer_no}</td>
                              
                              {/* F: CONTACT */}
                              <td className="border border-gray-300 text-center font-mono truncate">{nom.contact}</td>
                              
                              {/* G: LOADING POINT (Editable inline) */}
                              <td 
                                onClick={() => startEditCell(nom.id, 'loadingPoint', nom.loading_point)}
                                className="border border-gray-300 text-center font-bold uppercase truncate cursor-pointer hover:bg-yellow-50 bg-gray-50/30"
                              >
                                {editingCell?.id === nom.id && editingCell?.field === 'loadingPoint' ? (
                                  <input
                                    autoFocus
                                    value={editValue}
                                    onChange={e => setEditValue(e.target.value)}
                                    onBlur={() => handleCellBlur(nom.id, 'loadingPoint')}
                                    onKeyDown={e => handleCellKeyDown(e, nom.id, 'loadingPoint')}
                                    className="w-full h-full border-none bg-yellow-100 text-center outline-none uppercase font-bold px-1"
                                  />
                                ) : (
                                  nom.loading_point || '—'
                                )}
                              </td>
                              
                              {/* H: DESTINATION (Editable inline) */}
                              <td 
                                onClick={() => startEditCell(nom.id, 'destination', nom.destination)}
                                className="border border-gray-300 px-2 text-left font-bold uppercase truncate cursor-pointer hover:bg-yellow-50 bg-gray-50/30 text-blue-900"
                              >
                                {editingCell?.id === nom.id && editingCell?.field === 'destination' ? (
                                  <input
                                    autoFocus
                                    value={editValue}
                                    onChange={e => setEditValue(e.target.value)}
                                    onBlur={() => handleCellBlur(nom.id, 'destination')}
                                    onKeyDown={e => handleCellKeyDown(e, nom.id, 'destination')}
                                    className="w-full h-full border-none bg-yellow-100 text-left outline-none uppercase font-bold px-1"
                                  />
                                ) : (
                                  nom.destination || '—'
                                )}
                              </td>
                              
                              {/* I: CARGO (Editable inline) */}
                              <td 
                                onClick={() => startEditCell(nom.id, 'cargo', nom.cargo)}
                                className="border border-gray-300 px-2 text-left font-medium uppercase truncate cursor-pointer hover:bg-yellow-50 bg-gray-50/30 text-gray-700"
                              >
                                {editingCell?.id === nom.id && editingCell?.field === 'cargo' ? (
                                  <input
                                    autoFocus
                                    value={editValue}
                                    onChange={e => setEditValue(e.target.value)}
                                    onBlur={() => handleCellBlur(nom.id, 'cargo')}
                                    onKeyDown={e => handleCellKeyDown(e, nom.id, 'cargo')}
                                    className="w-full h-full border-none bg-yellow-100 text-left outline-none uppercase font-bold px-1"
                                  />
                                ) : (
                                  nom.cargo || '—'
                                )}
                              </td>
                              
                              {/* J: ACTIONS (Approve / Reject) */}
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
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
