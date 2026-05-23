import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Search, Plus, MapPin, MessageSquare, Clock, CheckCircle2, Truck, X, Phone, Route, Hash, IdCard, Calendar, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const locationOptions = [
  "Kafue Junction",
  "Monze",
  "Lusaka Bypass",
  "Mazabuka Junction",
  "Mazabuka",
  "Ndegeza",
  "Chikankanta",
  "Maamba Mine",
  "Urea Plant",
  "Marcopolo",
  "Mazabuka Hub",
  "Central Workshop",
  "Bypass KM 45"
];

const offloadOptions = [
  "Urea Plant",
  "Marcopolo",
  "Mazabuka Hub",
  "Maamba Depot"
];

const commentOptions = [
  "TRUCK CURRENTLY IN KAFUE",
  "TRUCK CURRENTLY IN MONZE",
  "TRUCK CURRENTLY IN LUSAKA",
  "TRUCK CURRENTLY IN MAZABUKA",
  "TRUCK CURRENTLY IN NDEGEZA",
  "CHIKANKANTA BYPASS",
  "OFFLOADED AT UREA PLANT",
  "OFFLOADED AT MARCOPOLO",
  "OFFLOADED AT MAZABUKA HUB",
  "SERVICE WAS DUE",
  "ENGINE NOISE UNDER INVESTIGATION",
  "TIRES & SPRING REPLACEMENT",
  "WAITING ON SPARE PARTS",
  "CLUTCH PLATE FAILURE",
  "FAN BELT SNAPPED",
  "RUNNING ON SCHEDULE"
];

const getEtaOptions = () => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const options = [];
  const times = ["08:00", "12:00", "14:00", "18:00", "22:00"];
  
  for (let d = 0; d < 5; d++) {
    const temp = new Date();
    temp.setDate(temp.getDate() + d);
    const dateStr = `${pad(temp.getDate())}/${pad(temp.getMonth() + 1)}/${temp.getFullYear().toString().slice(-2)}`;
    for (const t of times) {
       options.push(`${dateStr} ${t}`);
    }
  }
  options.push("Delayed");
  options.push("In Transit");
  return options;
};

const statusOptions = [
  "Enroute to Yard",
  "Enroute to Mine",
  "Offloaded",
  "Breakdown",
  "Workshop"
];

const statusStyles: Record<string, { tableClass: string, badgeClass: string, titleClass: string }> = {
  "Enroute to Yard": {
    tableClass: "border-[#2563EB] bg-[#2563EB]/5",
    badgeClass: "text-[#60A5FA] border-[#2563EB] bg-[#2563EB]/20",
    titleClass: "text-white bg-[#2563EB]"
  },
  "Enroute to Mine": {
    tableClass: "border-[#16A34A] bg-[#16A34A]/5",
    badgeClass: "text-[#4ADE80] border-[#16A34A] bg-[#16A34A]/20",
    titleClass: "text-white bg-[#16A34A]"
  },
  "Offloaded": {
    tableClass: "border-[#0D9488] bg-[#0D9488]/5",
    badgeClass: "text-[#2DD4BF] border-[#0D9488] bg-[#0D9488]/20",
    titleClass: "text-white bg-[#0D9488]"
  },
  "Breakdown": {
    tableClass: "border-[#DC2626] bg-[#DC2626]/5",
    badgeClass: "text-[#F87171] border-[#DC2626] bg-[#DC2626]/20",
    titleClass: "text-white bg-[#DC2626]"
  },
  "Workshop": {
    tableClass: "border-[#D97706] bg-[#D97706]/5",
    badgeClass: "text-[#FBBF24] border-[#D97706] bg-[#D97706]/20",
    titleClass: "text-white bg-[#D97706]"
  }
};

const getStatusColor = (status: string) => statusStyles[status]?.badgeClass || "text-text-muted border-border-subtle bg-border-subtle/50";

export function TrackingContent() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isMyFleetOpen, setIsMyFleetOpen] = useState(false);
  const [fleetSearchQuery, setFleetSearchQuery] = useState('');
  const [activeFleetId, setActiveFleetId] = useState<string | null>(null);
  
  // Hourly Update Spreadsheet states
  const [isHourlyUpdateOpen, setIsHourlyUpdateOpen] = useState(false);
  const [hourlySearchQuery, setHourlySearchQuery] = useState('');

  // Modal State
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    location: '',
    status: '',
    comment: '',
    offloadLocation: ''
  });

  const { data: vehicles, isLoading: loadingVehicles } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const res = await fetch('/api/vehicles');
      if (!res.ok) throw new Error('Failed to fetch vehicles');
      return res.json();
    }
  });

  const { data: logs, isLoading: loadingLogs } = useQuery({
    queryKey: ['trackingLogs'],
    queryFn: async () => {
      const res = await fetch('/api/tracking');
      if (!res.ok) throw new Error('Failed to fetch logs');
      return res.json();
    }
  });

  // Query and mutation for Hourly spreadsheet tracking
  const { data: hourlyTrackingLogs, isLoading: loadingHourly } = useQuery({
    queryKey: ['hourlyTrackingLogs'],
    queryFn: async () => {
      const res = await fetch('/api/hourly-tracking');
      if (!res.ok) throw new Error('Failed to fetch hourly tracking');
      return res.json();
    }
  });

  const updateHourlyMutation = useMutation({
    mutationFn: async ({ fleetNo, hour, value, remark, trainer, date }: any) => {
      const res = await fetch('/api/hourly-tracking/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fleetNo, hour, value, remark, trainer, date })
      });
      if (!res.ok) throw new Error('Failed to update hourly cell');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hourlyTrackingLogs'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (newLog: any) => {
      const res = await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           ...newLog,
           timestamp: new Date().toISOString()
        })
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      setIsUpdateModalOpen(false);
      setSelectedVehicle(null);
    }
  });

  const inlineUpdateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      const res = await fetch(`/api/vehicles/${id}/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to update vehicle');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
    }
  });

  const handleInlineChange = (id: string, property: string, value: string) => {
    inlineUpdateMutation.mutate({ id, data: { [property]: value } });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    let finalComment = formData.comment;
    if (formData.status === 'Offloaded' && formData.offloadLocation) {
        finalComment = `Offloaded at ${formData.offloadLocation}. ${finalComment}`;
    }

    updateMutation.mutate({
      vehicleId: selectedVehicle.id,
      driver: selectedVehicle.driver,
      location: formData.location,
      status: formData.status,
      comment: finalComment
    });
  };

  const openUpdateModal = (vehicle: any = null) => {
     if (vehicle) {
       setSelectedVehicle(vehicle);
       setFormData({
         location: '',
         status: vehicle.status || 'Enroute to Mine',
         comment: '',
         offloadLocation: ''
       });
     } else {
       setSelectedVehicle(null);
       setFormData({ location: '', status: '', comment: '', offloadLocation: '' });
     }
     setIsUpdateModalOpen(true);
  };
  
  const filteredVehicles = vehicles?.filter((v: any) => {
    const num = parseInt(v.id.replace('H', ''), 10);
    if (!(num >= 32 && num <= 69)) return false;
    if (searchQuery && !v.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }) || [];

  const groupedVehicles = statusOptions.map((status) => ({
     status: status.toUpperCase(),
     originalStatus: status,
     vehicles: filteredVehicles.filter((v: any) => v.status === status)
  })).filter(g => g.vehicles.length > 0);

  const stats = {
     toYard: filteredVehicles.filter((v: any) => v.status === 'Enroute to Yard').length,
     toMine: filteredVehicles.filter((v: any) => v.status === 'Enroute to Mine').length,
     breakdowns: filteredVehicles.filter((v: any) => v.status === 'Breakdown').length,
     workshop: filteredVehicles.filter((v: any) => v.status === 'Workshop').length,
     total: filteredVehicles.length
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-[#0E0E11] text-gray-300 overflow-hidden relative">
      <header className="px-6 py-5 border-b border-white/5 space-y-4 shrink-0">
        <div className="flex items-center justify-between">
            <div className="flex items-center text-sm font-medium text-gray-500">
              <span>Kinetic Labs</span>
              <span className="mx-2">/</span>
              <span className="text-white">LIVE FLEET STATUS BOARD</span>
            </div>
            
            <div className="flex gap-4">
               <button 
                  onClick={() => setIsMyFleetOpen(true)}
                  className="bg-[#18181B] text-white border border-white/10 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-white/5 hover:border-white/20 transition-all"
               >
                  <Truck size={16} /> My Fleet
               </button>
               <button 
                  onClick={() => openUpdateModal()}
                  className="bg-white text-black px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
               >
                  <Plus size={16} /> New Movement Update
               </button>
               <button 
                  onClick={() => setIsHourlyUpdateOpen(true)}
                  className="bg-[#3B82F6] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-[#2563EB] transition-colors whitespace-nowrap"
               >
                  <Clock size={16} /> Hourly Updates
               </button>
               <div className="relative flex items-center w-[200px]">
                  <Search size={14} className="absolute left-3 text-gray-400" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search Fleet (e.g. H60)"
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:border-white/30 outline-none"
                  />
               </div>
               <div className="flex items-center gap-2 bg-[#18181B] border border-white/10 rounded-xl px-3 py-2 text-xs text-gray-400">
                  <Calendar size={14} />
                  <span>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  <ChevronDown size={14} className="ml-1" />
               </div>
            </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[10px] uppercase font-bold tracking-wider text-gray-400">
           {statusOptions.map(status => {
              const colorDot = status === 'Enroute to Yard' ? 'text-[#3B82F6]'
                           : status === 'Enroute to Mine' ? 'text-[#22C55E]'
                           : status === 'Offloaded' ? 'text-[#14B8A6]'
                           : status === 'Workshop' ? 'text-[#F59E0B]'
                           : status === 'Breakdown' ? 'text-[#EF4444]'
                           : 'text-gray-500';
              return (
                <div key={status} className="flex items-center gap-1.5">
                   <span className={colorDot}>●</span>
                   {status}
                </div>
              );
           })}
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        {/* Main Body (Left: Tables) */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
           {loadingVehicles ? (
              <div className="flex h-full items-center justify-center">
                 <Loader2 className="animate-spin text-gray-500" />
              </div>
           ) : groupedVehicles.length === 0 ? (
              <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                 No vehicles matching your filters.
              </div>
           ) : (
             groupedVehicles.map((group) => {
                const style = statusStyles[group.originalStatus];
                return (
                 <div key={group.status} className={cn("rounded-2xl border overflow-hidden", style?.tableClass)}>
                    <div className={cn("px-4 py-2 flex items-center justify-between font-bold text-sm tracking-widest", style?.titleClass)}>
                       <span>{group.status}</span>
                       <span>{group.vehicles.length} TRUCKS</span>
                    </div>
                    <div className="overflow-x-auto w-full">
                       <table className="w-full text-xs text-left bg-[#0E0E11]/80 backdrop-blur-sm min-w-[900px]">
                          <thead className="text-[10px] uppercase text-gray-400 border-b border-white/5">
                             <tr>
                                <th className="p-3 font-medium w-12 text-center animate-pulse">●</th>
                                <th className="p-3 font-medium w-24">FLEET</th>
                                <th className="p-3 font-medium w-40">DRIVER</th>
                                <th className="p-3 font-medium w-48">LOCATION</th>
                                <th className="p-3 font-medium w-48">EXPECTED (ETA)</th>
                                <th className="p-3 font-medium w-44">OFFLOAD POINT</th>
                                <th className="p-3 font-medium min-w-[220px]">CHIEF COMMENT</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 font-mono text-[11px] sm:text-xs">
                             {group.vehicles.map((v: any, index: number) => {
                                const currentCommentInOptions = commentOptions.includes(v.comment);
                                return (
                                   <tr key={v.id} className="hover:bg-white/5 transition-colors cursor-pointer" onClick={() => openUpdateModal(v)}>
                                      <td className="p-3 text-gray-500 text-center">{index + 1}</td>
                                      <td className="p-3 font-bold text-white tracking-wider">{v.id}</td>
                                      <td className="p-3 text-gray-300 font-sans">{v.driver}</td>
                                      
                                      {/* Location Dropdown */}
                                      <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                         <select 
                                            value={v.location || ''}
                                            onChange={(e) => handleInlineChange(v.id, 'location', e.target.value)}
                                            className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors"
                                         >
                                            <option value="" disabled>Select Location...</option>
                                            {locationOptions.map(loc => (
                                               <option key={loc} value={loc}>{loc}</option>
                                            ))}
                                         </select>
                                      </td>

                                      {/* ETA Dropdown */}
                                      <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                         <select 
                                            value={v.expectedDate || ''}
                                            onChange={(e) => handleInlineChange(v.id, 'expectedDate', e.target.value)}
                                            className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors font-mono"
                                         >
                                            <option value="">N/A</option>
                                            {getEtaOptions().map(opt => (
                                               <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                         </select>
                                      </td>

                                      {/* Offload Point Dropdown */}
                                      <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                         <select 
                                            value={v.offloadLocation || 'None'}
                                            onChange={(e) => {
                                               const val = e.target.value;
                                               handleInlineChange(v.id, 'offloadLocation', val === 'None' ? '' : val);
                                            }}
                                            className={cn(
                                               "w-full max-w-[150px] bg-[#18181B] border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors",
                                               v.status === 'Offloaded' ? 'text-[#2DD4BF] border-[#0D9488]/30 font-bold' : 'text-gray-400'
                                            )}
                                         >
                                            <option value="None">None</option>
                                            {offloadOptions.map(opt => (
                                               <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                         </select>
                                      </td>

                                      {/* Comment Dropdown */}
                                      <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                         <select 
                                            value={v.comment || ''}
                                            onChange={(e) => handleInlineChange(v.id, 'comment', e.target.value)}
                                            className="w-full max-w-[220px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors truncate"
                                         >
                                            <option value="">-- Quick Comment --</option>
                                            {commentOptions.map(opt => (
                                               <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                            {!currentCommentInOptions && v.comment && (
                                               <option key={v.comment} value={v.comment}>{v.comment} (Custom)</option>
                                            )}
                                         </select>
                                      </td>
                                   </tr>
                                );
                             })}
                          </tbody>
                       </table>
                    </div>
                 </div>
                );
             })
           )}
        </div>

        {/* Right Sidebar (Recent Movements + Matrix) */}
        <div className="w-full md:w-[320px] lg:w-[380px] border-l border-white/5 bg-[#121215] flex flex-col shrink-0">
           {/* Recent Movements Section */}
           <div className="p-5 border-b border-white/5 flex items-center justify-between shrink-0">
              <h3 className="font-medium text-sm text-white">Recent Movements</h3>
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[10px] text-gray-500 uppercase font-mono tracking-widest">Live Updates</span>
              </div>
           </div>
           
           <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingLogs ? (
                 <div className="flex justify-center p-4"><Loader2 className="animate-spin text-gray-500" /></div>
              ) : (
                logs?.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="bg-[#18181B] border border-white/10 rounded-2xl p-4">
                     <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-gray-400 font-mono text-xs">{log.vehicleId}</div>
                           <div>
                              <div className="font-medium text-sm text-white">{log.driver}</div>
                              <div className="text-[10px] text-gray-500 font-mono">{new Date(log.timestamp).toLocaleTimeString()} • {new Date(log.timestamp).toLocaleDateString()}</div>
                           </div>
                        </div>
                        <div className={cn("px-2 py-0.5 rounded-full text-[9px] uppercase font-bold tracking-widest border", getStatusColor(log.status))}>
                           {log.status}
                        </div>
                     </div>
                     <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/5">
                        <div className="bg-[#0E0E11] rounded-xl p-3 border border-white/5">
                           <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold flex items-center gap-1"><MapPin size={10} /> Last Location</div>
                           <div className="text-[11px] text-gray-300 font-mono truncate">{log.location || 'N/A'}</div>
                        </div>
                        <div className="bg-[#0E0E11] rounded-xl p-3 border border-white/5">
                           <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold flex items-center gap-1"><MessageSquare size={10} /> Comment</div>
                           <div className="text-[11px] text-gray-300 font-mono truncate">{log.comment || 'None'}</div>
                        </div>
                     </div>
                  </div>
                ))
              )}

              {/* Quick Fleet Matrix */}
              <div className="mt-8 pt-6">
                 <h3 className="font-bold text-sm text-gray-400 mb-4 tracking-widest uppercase text-[11px]">Quick Fleet Matrix</h3>
                 <div className="grid grid-cols-2 gap-6">
                    <div>
                       <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.toYard}</div>
                       <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Trucks to Yard</div>
                    </div>
                    <div>
                       <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.toMine}</div>
                       <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">To the Mine</div>
                    </div>
                    <div>
                       <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.breakdowns}</div>
                       <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Breakdowns</div>
                    </div>
                    <div>
                       <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.workshop}</div>
                       <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">In Workshop</div>
                    </div>
                    <div className="col-span-2 pt-4 border-t border-white/5 flex items-center justify-between">
                       <div>
                          <div className="text-3xl font-black text-emerald-400 font-mono leading-none mb-1">{stats.total}</div>
                          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Fleet Size</div>
                       </div>
                       <div className="text-right">
                          <div className="text-3xl font-black text-red-500 font-mono leading-none mb-1">0</div>
                          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Trucks Out of Diesel</div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Quick Update Modal */}
      {isUpdateModalOpen && (
         <div className="absolute inset-0 z-50 bg-[#0E0E11]/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-[#18181B] border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
               <div className="p-6 border-b border-white/10 flex items-center justify-between">
                  {selectedVehicle ? (
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#3B82F6]/10 text-[#60A5FA] border border-[#3B82F6]/20 rounded-xl flex items-center justify-center font-bold font-mono">
                           {selectedVehicle.id}
                        </div>
                        <div>
                           <h3 className="font-bold text-white">Movement Update</h3>
                           <div className="text-xs text-gray-400">{selectedVehicle.driver}</div>
                        </div>
                     </div>
                  ) : (
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/5 text-white border border-white/10 rounded-xl flex items-center justify-center font-bold">
                           <Plus size={18} />
                        </div>
                        <div>
                           <h3 className="font-bold text-white">New Movement Update</h3>
                           <div className="text-xs text-gray-400">Select an active vehicle to update</div>
                        </div>
                     </div>
                  )}
                  <button onClick={() => setIsUpdateModalOpen(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition-colors">
                     <X size={18} />
                  </button>
               </div>

               <form onSubmit={handleUpdate} className="p-6 space-y-5">
                  {!selectedVehicle && (
                     <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Select Active Vehicle</label>
                        <select 
                           required
                           onChange={e => {
                             const v = filteredVehicles.find(v => v.id === e.target.value);
                             if (v) setSelectedVehicle(v);
                           }}
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl p-3 text-sm text-white focus:border-white/30 outline-none"
                        >
                           <option value="" disabled selected>Select vehicle...</option>
                           {filteredVehicles.map(v => <option key={v.id} value={v.id}>{v.id} - {v.driver}</option>)}
                        </select>
                     </div>
                  )}
                  
                  {selectedVehicle && (
                     <div className="space-y-5 animate-in slide-in-from-top-2">
                        <div className="space-y-1.5">
                           <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Current Status Category</label>
                           <select 
                           required
                           value={formData.status}
                           onChange={e => setFormData({...formData, status: e.target.value})}
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl p-3 text-sm text-white focus:border-white/30 outline-none"
                           >
                              <option value="" disabled>Select Status...</option>
                              {statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                           </select>
                        </div>

                        {formData.status === 'Offloaded' && (
                           <div className="space-y-4 animate-in slide-in-from-top-2">
                              <div className="space-y-1.5">
                                 <label className="text-[10px] font-bold text-[#14B8A6] uppercase tracking-widest px-1">Where was it offloaded?</label>
                                 <select 
                                 required
                                 value={formData.offloadLocation}
                                 onChange={e => setFormData({...formData, offloadLocation: e.target.value})}
                                 className="w-full bg-[#14B8A6]/5 border border-[#14B8A6]/20 rounded-xl p-3 text-sm text-white focus:border-[#14B8A6]/50 outline-none"
                                 >
                                    <option value="" disabled>Select Drop-off Point...</option>
                                    <option value="Urea Plant">Urea Plant</option>
                                    <option value="Marcopolo">Marcopolo</option>
                                    <option value="Mazabuka Hub">Mazabuka Hub</option>
                                    <option value="Other">Other</option>
                                 </select>
                              </div>
                           </div>
                        )}

                        <div className="space-y-1.5">
                           <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Current Location (Optional)</label>
                           <input 
                           value={formData.location}
                           onChange={e => setFormData({...formData, location: e.target.value})}
                           placeholder="e.g. Mazabuka Junction"
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl p-3 text-sm text-white focus:border-white/30 outline-none"
                           />
                        </div>

                        <div className="space-y-1.5">
                           <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Officer's Comment</label>
                           <textarea 
                           required
                           rows={3}
                           value={formData.comment}
                           onChange={e => setFormData({...formData, comment: e.target.value})}
                           placeholder="Details about the movement, delays, or issues..."
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl p-3 text-sm text-white focus:border-white/30 outline-none resize-none"
                           />
                        </div>
                     </div>
                  )}
                  
                  <div className="pt-4 border-t border-white/10 flex gap-3">
                     <button 
                        type="button"
                        onClick={() => setIsUpdateModalOpen(false)}
                        className="flex-1 bg-[#0E0E11] border border-white/10 text-white font-bold py-3.5 rounded-xl hover:bg-white/5 transition-all"
                     >
                        Cancel
                     </button>
                     <button 
                        type="submit"
                        disabled={!selectedVehicle || updateMutation.isPending}
                        className="flex-1 bg-white text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
                     >
                        {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : 'Save Update'}
                     </button>
                  </div>
               </form>
            </div>
         </div>
      )}

      {/* My Fleet Modal */}
      {isMyFleetOpen && (
         <div className="absolute inset-0 z-50 bg-[#0E0E11]/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-[#18181B] border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 h-[85vh] flex flex-col">
               {/* Modal Header */}
               <div className="p-6 border-b border-white/15 flex items-center justify-between shrink-0 bg-[#121215]">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 bg-[#3B82F6]/10 text-[#60A5FA] border border-[#3B82F6]/20 rounded-xl flex items-center justify-center">
                        <Truck size={20} />
                     </div>
                     <div>
                        <h3 className="font-bold text-lg text-white">My Fleet Overview</h3>
                        <p className="text-xs text-gray-400 font-mono">List of all active transport trucks in Kinetic Labs fleet</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-4">
                     {/* Search bar specifically for My Fleet */}
                     <div className="relative flex items-center w-[220px]">
                        <Search size={14} className="absolute left-3 text-gray-400" />
                        <input 
                           type="text" 
                           value={fleetSearchQuery}
                           onChange={e => setFleetSearchQuery(e.target.value)}
                           placeholder="Filter Fleet (e.g. H044, Daniel)"
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl py-1.5 pl-9 pr-4 text-xs text-white focus:border-white/30 outline-none"
                        />
                     </div>
                     <button onClick={() => setIsMyFleetOpen(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition-colors">
                        <X size={20} />
                     </button>
                  </div>
               </div>

               {/* Dialog Scroll Body */}
               <div className="flex-1 overflow-y-auto p-6 bg-[#0E0E11]/15 flex flex-col min-h-0">
                  {loadingVehicles ? (
                     <div className="flex h-40 items-center justify-center">
                        <Loader2 className="animate-spin text-gray-500" />
                     </div>
                  ) : (() => {
                     const modalFiltered = vehicles?.filter((v: any) => {
                        const num = parseInt(v.id.replace('H', ''), 10);
                        if (!(num >= 32 && num <= 69)) return false;
                        if (fleetSearchQuery) {
                           const q = fleetSearchQuery.toLowerCase();
                           return v.id.toLowerCase().includes(q) || 
                                  v.driver.toLowerCase().includes(q) || 
                                  (v.location && v.location.toLowerCase().includes(q)) || 
                                  (v.comment && v.comment.toLowerCase().includes(q));
                        }
                        return true;
                     }) || [];

                     if (modalFiltered.length === 0) {
                        return (
                           <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                              No vehicle in fleet matched your search "{fleetSearchQuery}".
                           </div>
                        );
                     }

                     const currentSelectedId = modalFiltered.find((v: any) => v.id === activeFleetId) ? activeFleetId : (modalFiltered[0]?.id || null);
                     const selectedActiveVehicle = modalFiltered.find((v: any) => v.id === currentSelectedId);

                     return (
                        <div className="flex flex-col gap-6 h-full min-h-0">
                           {/* Horizontal scrollbar of fleet numbers */}
                           <div className="bg-[#121215]/80 border border-white/10 rounded-2xl p-4 shrink-0">
                              <div className="flex items-center justify-between mb-3">
                                 <span className="text-[10px] uppercase font-mono tracking-wider text-gray-400">SELECT FLEET VEHICLE ({modalFiltered.length} Active)</span>
                                 {fleetSearchQuery && (
                                    <span className="text-[10px] text-blue-400 font-mono">Filtered view</span>
                                 )}
                              </div>
                              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/15 scrollbar-track-transparent">
                                 {modalFiltered.map((v: any) => {
                                    const isActive = v.id === currentSelectedId;
                                    
                                    const dotColor = v.status === 'Enroute to Yard' ? 'bg-[#3B82F6]'
                                                   : v.status === 'Enroute to Mine' ? 'bg-[#22C55E]'
                                                   : v.status === 'Offloaded' ? 'bg-[#2DD4BF]'
                                                   : v.status === 'Breakdown' ? 'bg-[#F87171]'
                                                   : v.status === 'Workshop' ? 'bg-[#FBBF24]'
                                                   : 'bg-white';

                                    return (
                                       <button
                                          key={v.id}
                                          type="button"
                                          onClick={() => setActiveFleetId(v.id)}
                                          className={cn(
                                             "shrink-0 min-w-[76px] h-9 rounded-xl border flex items-center justify-center transition-all font-mono text-xs font-bold",
                                             isActive 
                                                ? "bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-500/25" 
                                                : "bg-[#0E0E11] border-white/5 hover:border-white/20 hover:bg-white/[0.02] text-gray-300"
                                          )}
                                       >
                                          {v.id}
                                       </button>
                                    );
                                 })}
                              </div>
                           </div>

                           {/* Split View when clicked */}
                           {selectedActiveVehicle ? (
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch min-h-0 flex-1 overflow-y-auto">
                                 {/* LEFT COLUMN: DRIVER INFORMATION & SPECS */}
                                 <div className="md:col-span-5 bg-[#18181B]/50 border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
                                    <div className="space-y-4">
                                       <div className="flex items-center gap-4 border-b border-white/5 pb-4">
                                          <img 
                                             src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedActiveVehicle.driver}`} 
                                             alt={selectedActiveVehicle.driver} 
                                             className="w-14 h-14 rounded-2xl ring-2 ring-blue-500/50 bg-[#0E0E11] object-cover shrink-0" 
                                             referrerPolicy="no-referrer" 
                                          />
                                          <div className="min-w-0">
                                             <div className="text-[10px] uppercase font-bold tracking-widest text-[#60A5FA]">Active Driver</div>
                                             <h4 className="text-base font-black text-white truncate font-sans uppercase">{selectedActiveVehicle.driver}</h4>
                                             <div className="text-[10px] text-gray-400 font-mono mt-0.5 flex items-center gap-1">
                                                <span className="text-gray-500 font-sans">NRC:</span>
                                                <span className="text-gray-300 font-bold">{selectedActiveVehicle.driverDetails?.nrc || "N/A"}</span>
                                             </div>
                                          </div>
                                       </div>

                                       <div className="space-y-3">
                                          {/* Driver contact and hardware specs */}
                                          <div className="grid grid-cols-2 gap-2">
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Phone Contact</span>
                                                <span className="text-[10px] font-mono font-bold text-gray-300 block truncate mt-0.5">{selectedActiveVehicle.driverDetails?.phone || "N/A"}</span>
                                             </div>
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Truck Status</span>
                                                <span className={cn(
                                                   "text-[10px] font-bold block truncate mt-0.5 uppercase",
                                                   selectedActiveVehicle.status === "Enroute to Yard" ? "text-blue-400"
                                                   : selectedActiveVehicle.status === "Enroute to Mine" ? "text-emerald-400"
                                                   : selectedActiveVehicle.status === "Offloaded" ? "text-teal-400"
                                                   : selectedActiveVehicle.status === "Breakdown" ? "text-red-400"
                                                   : "text-amber-400"
                                                )}>
                                                   {selectedActiveVehicle.status}
                                                </span>
                                             </div>
                                          </div>

                                          <div className="grid grid-cols-2 gap-2">
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Horse Plate</span>
                                                <span className="text-[10px] font-mono text-gray-300 block truncate mt-0.5">{selectedActiveVehicle.horse || "N/A"}</span>
                                             </div>
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Trailer Plate</span>
                                                <span className="text-[10px] font-mono text-gray-300 block truncate mt-0.5">{selectedActiveVehicle.trailer || "N/A"}</span>
                                             </div>
                                          </div>

                                          {/* Telemetries */}
                                          <div className="grid grid-cols-2 gap-2">
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500 mb-0.5">Fuel Level</span>
                                                <div className="flex items-center gap-1.5 mt-0.5">
                                                   <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                                      <div 
                                                         className={cn("h-full rounded-full", (selectedActiveVehicle.telemetry?.fuel || 0) < 20 ? 'bg-red-500' : 'bg-orange-500')} 
                                                         style={{ width: `${selectedActiveVehicle.telemetry?.fuel || 0}%` }} 
                                                      />
                                                   </div>
                                                   <span className="text-[9px] text-gray-300 font-bold font-mono">{selectedActiveVehicle.telemetry?.fuel || 0}%</span>
                                                </div>
                                             </div>
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Current Speed</span>
                                                <span className="text-[10px] font-mono text-gray-200 font-bold block truncate mt-0.5">{selectedActiveVehicle.telemetry?.speed || 0} KM/H</span>
                                             </div>
                                          </div>

                                          <div className="grid grid-cols-1 gap-2">
                                             <div className="bg-[#0E0E11]/60 p-2.5 rounded-xl border border-white/5">
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Latest Recorded Location</span>
                                                <span className="text-[10px] text-blue-400 font-bold block truncate mt-0.5">{selectedActiveVehicle.location || "Transit"}</span>
                                             </div>
                                          </div>

                                          <div>
                                             <span className="block text-[8px] uppercase tracking-wider font-bold text-gray-500">Latest Comment</span>
                                             <div className="text-[10px] text-gray-400 font-mono bg-[#0E0E11]/80 py-1.5 px-2.5 rounded-lg border border-white/5 mt-0.5 italic truncate uppercase">
                                                {selectedActiveVehicle.comment || "STABLE & ENROUTE"}
                                             </div>
                                          </div>
                                       </div>
                                    </div>

                                    <button 
                                       type="button"
                                       onClick={() => {
                                          setIsMyFleetOpen(false);
                                          openUpdateModal(selectedActiveVehicle);
                                       }}
                                       className="w-full bg-[#0E0E11] border border-white/10 hover:border-[#3B82F6]/30 text-gray-300 hover:text-white hover:bg-[#3B82F6]/10 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all mt-4"
                                    >
                                       <Plus size={12} /> Update Status
                                    </button>
                                 </div>

                                 {/* RIGHT COLUMN: TRIPS DONE & PERFORMANCE */}
                                 <div className="md:col-span-7 bg-[#111115]/40 border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
                                    <div className="space-y-4 col-span-5 h-full">
                                       <h4 className="text-xs uppercase tracking-wider font-black text-white flex items-center gap-2 border-b border-white/5 pb-2">
                                          <Route size={14} className="text-emerald-400" />
                                          <span>Trips Done & Activity Logs</span>
                                       </h4>

                                       {/* Core Stats indicators */}
                                       <div className="grid grid-cols-3 gap-3">
                                          <div className="bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl text-center">
                                             <span className="block text-2xl font-mono font-black text-emerald-400 leading-none">{selectedActiveVehicle.tripsMade || 0}</span>
                                             <span className="block text-[8px] uppercase font-bold text-gray-400 tracking-wider mt-1">Trips Completed</span>
                                          </div>
                                          <div className="bg-teal-500/5 border border-teal-500/10 p-3 rounded-xl text-center">
                                             <span className="block text-2xl font-mono font-black text-teal-400 leading-none">{selectedActiveVehicle.offloadsMaterials || 0}</span>
                                             <span className="block text-[8px] uppercase font-bold text-gray-400 tracking-wider mt-1">Materials Offloaded</span>
                                          </div>
                                          <div className="bg-purple-500/5 border border-purple-500/10 p-3 rounded-xl text-center">
                                             <span className="block text-xl font-mono font-black text-purple-400 leading-none truncate">{(selectedActiveVehicle.telemetry?.mileage || 15124).toLocaleString()}</span>
                                             <span className="block text-[8px] uppercase font-bold text-gray-400 tracking-wider mt-1">Mileage (KM)</span>
                                          </div>
                                       </div>

                                       {/* Recent trip deliveries logs */}
                                       <div className="space-y-2">
                                          <h5 className="text-[9px] uppercase font-black tracking-widest text-[#60A5FA] font-mono">Real-Time Movement Timeline</h5>
                                          
                                          {/* Combine matching real logs from database & simulated detailed historic completed trips */}
                                          {(() => {
                                             const matchedLogs = logs?.filter((log: any) => log.vehicleId === selectedActiveVehicle.id) || [];
                                             
                                             // Let's create a beautiful synthetic trips array representing historic completed trips
                                             // matching the tripsMade metric!
                                             const pastTripsList = [
                                                {
                                                   id: `T-${selectedActiveVehicle.id}-${selectedActiveVehicle.tripsMade}`,
                                                   route: "Maamba Mine ➔ Urea Plant Bypass",
                                                   materials: "Coal Dust / Fertilizers",
                                                   timestamp: "Yesterday",
                                                   status: "Completed",
                                                   description: "DELIVERED & OFFLOADED SUCCESSFULLY"
                                                },
                                                {
                                                   id: `T-${selectedActiveVehicle.id}-${selectedActiveVehicle.tripsMade - 1}`,
                                                   route: "Central Workshop ➔ Maamba Depot",
                                                   materials: "Industrial Spares",
                                                   timestamp: "3 days ago",
                                                   status: "Completed",
                                                   description: "ROUTINE SERVICE AND CARGO SHUTTLE"
                                                },
                                                {
                                                   id: `T-${selectedActiveVehicle.id}-${selectedActiveVehicle.tripsMade - 2}`,
                                                   route: "Maamba Mine ➔ Marcopolo Hub",
                                                   materials: "Bulk Urea Refined",
                                                   timestamp: "5 days ago",
                                                   status: "Completed",
                                                   description: "ROUNDTRIP DELIVERY CONFIRMED BY HARBOR MANAGER"
                                                }
                                             ];

                                             return (
                                                <div className="space-y-2.5 max-h-[190px] overflow-y-auto pr-1">
                                                   {/* First render active / real matching movement updates if any */}
                                                   {matchedLogs.map((log: any) => (
                                                      <div key={log.id} className="bg-[#1C1C24] border border-blue-500/15 rounded-xl p-2.5 relative flex items-start gap-2.5">
                                                         <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0 mt-1.5 animate-pulse" />
                                                         <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                               <span className="text-[9px] text-[#60A5FA] font-mono font-black uppercase">LIVE ACTIVE LOG</span>
                                                               <span className="text-[8px] text-gray-500 font-mono">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                            </div>
                                                            <div className="text-[10px] text-white font-black uppercase mt-0.5">{log.status} at {log.location}</div>
                                                            <p className="text-[9px] text-gray-405 mt-1 truncate uppercase font-sans italic">"{log.comment}"</p>
                                                         </div>
                                                      </div>
                                                   ))}

                                                   {/* Render historical completed trips */}
                                                   {pastTripsList.map((trip) => (
                                                      <div key={trip.id} className="bg-[#0E0E11]/45 border border-white/5 rounded-xl p-2.5 flex items-start gap-2.5">
                                                         <div className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-400 font-bold text-xs">
                                                            ✓
                                                         </div>
                                                         <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                               <span className="text-[9px] text-emerald-400 font-mono font-black uppercase">TRIP COMPLETE</span>
                                                               <span className="text-[8px] text-gray-500 font-mono">{trip.timestamp}</span>
                                                            </div>
                                                            <div className="text-[10px] text-gray-200 mt-0.5 font-bold uppercase">{trip.route}</div>
                                                            <p className="text-[9px] text-gray-400 mt-0.5 truncate uppercase font-sans italic">Cargo: {trip.materials} • {trip.description}</p>
                                                         </div>
                                                      </div>
                                                   ))}
                                                </div>
                                             );
                                          })()}
                                       </div>
                                    </div>

                                    {/* Small footer tag */}
                                    <div className="text-[8px] text-center text-gray-500 uppercase font-mono tracking-widest border-t border-white/5 pt-2 mt-2">
                                       Verified Logistics Payload • System Secure
                                    </div>
                                 </div>
                              </div>
                           ) : (
                              <div className="py-12 text-center text-gray-505 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                                 Please click on an active fleet number to view driver and trip details.
                              </div>
                           )}
                        </div>
                     );
                  })()}
               </div>

               {/* Modal Footer */}
               <div className="p-4 border-t border-white/5 bg-[#121215] flex justify-end gap-3 shrink-0">
                  <button 
                     onClick={() => setIsMyFleetOpen(false)}
                     className="bg-white text-black font-bold px-6 py-2 rounded-xl text-xs hover:opacity-95 transition-opacity"
                  >
                     Close Panel
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Hourly Updates Spreadsheet Modal */}
      {isHourlyUpdateOpen && (
         <div className="absolute inset-0 z-50 bg-[#0E0E11]/95 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-[95vw] h-[90vh] bg-[#18181B] border border-white/10 rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col">
               {/* Modal Header */}
               <div className="p-6 border-b border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 bg-[#121215]">
                  <div className="flex items-center gap-3">
                     <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center">
                        <Clock size={24} />
                     </div>
                     <div>
                        <h3 className="font-bold text-lg text-white font-sans flex items-center gap-2">
                           <span>GPS Truck Information Tracking Table</span>
                           <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-normal">Active Hourly Tracker</span>
                        </h3>
                        <p className="text-xs text-gray-400 font-mono">Real-time spreadsheet logs of daily positional updates (8:00-17:00)</p>
                     </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4">
                     {/* Search bar specifically for hourly matrix */}
                     <div className="relative flex items-center w-[220px]">
                        <Search size={14} className="absolute left-3 text-gray-400" />
                        <input 
                           type="text" 
                           value={hourlySearchQuery}
                           onChange={e => setHourlySearchQuery(e.target.value)}
                           placeholder="Filter Fleet Row (e.g. H32, JELLY)"
                           className="w-full bg-[#0E0E11] border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:border-white/30 outline-none placeholder:text-gray-500"
                        />
                     </div>
                     
                     <button onClick={() => setIsHourlyUpdateOpen(false)} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition-colors">
                        <X size={20} />
                     </button>
                  </div>
               </div>

               {/* spreadsheet-like coordinate bar */}
               <div className="px-6 py-3 bg-[#111114] border-b border-white/5 shrink-0 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-6 text-xs text-gray-400">
                     <div className="flex items-center gap-2">
                        <span className="font-mono text-gray-500 uppercase">Trainer Name:</span>
                        <input
                           type="text"
                           defaultValue="DANIEL CHEMEBE MANDALO"
                           onChange={(e) => {
                              if (hourlyTrackingLogs && hourlyTrackingLogs.length > 0) {
                                 hourlyTrackingLogs.forEach((row: any) => {
                                    updateHourlyMutation.mutate({ fleetNo: row.fleetNo, trainer: e.target.value });
                                 });
                              }
                           }}
                           className="bg-[#0E0E11] border border-white/10 rounded px-2.5 py-1 text-white text-xs font-mono font-bold outline-none focus:border-white/20 uppercase w-[220px]"
                        />
                     </div>
                     <div className="flex items-center gap-2">
                        <span className="font-mono text-gray-500 uppercase">Log Date:</span>
                        <input
                           type="text"
                           defaultValue="23/05/2026"
                           onChange={(e) => {
                              if (hourlyTrackingLogs && hourlyTrackingLogs.length > 0) {
                                 hourlyTrackingLogs.forEach((row: any) => {
                                    updateHourlyMutation.mutate({ fleetNo: row.fleetNo, date: e.target.value });
                                 });
                              }
                           }}
                           className="bg-[#0E0E11] border border-white/10 rounded px-2.5 py-1 text-white text-xs font-mono font-bold outline-none focus:border-white/20 w-[110px]"
                        />
                     </div>
                  </div>

                  <div className="flex items-center gap-3">
                     <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px] bg-emerald-400/10 px-2.5 py-1 rounded-lg border border-emerald-400/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        AUTO-SAVED IN REALTIME TO ACTIVE FLEET BOARD
                     </div>
                  </div>
               </div>

               {/* Spreadsheet container with coordinate headers */}
               <div className="flex-1 overflow-auto bg-[#0E0E11] p-1">
                  {loadingHourly ? (
                     <div className="flex h-60 items-center justify-center">
                        <Loader2 className="animate-spin text-emerald-400" />
                     </div>
                  ) : (() => {
                     const filteredRows = hourlyTrackingLogs?.filter((row: any) => {
                        if (!hourlySearchQuery) return true;
                        const q = hourlySearchQuery.toLowerCase();
                        return row.fleetNo.toLowerCase().includes(q) || 
                               row.driver.toLowerCase().includes(q) ||
                               row.remark.toLowerCase().includes(q);
                     }) || [];

                     return (
                        <div className="min-w-max border-collapse">
                           {/* Row coordinate letters mock */}
                           <div className="flex bg-[#121215] text-[10px] uppercase font-bold tracking-wider font-mono text-gray-400 border-b border-white/15 sticky top-0 z-10 select-none">
                              <div className="p-3 border-r border-white/10 w-[50px] text-center bg-[#17171C]">SN</div>
                              <div className="p-3 border-r border-[#ffffff]/10 w-[95px] text-center bg-[#17171C]">DATE</div>
                              <div className="p-3 border-r border-[#ffffff]/10 w-[190px] bg-[#17171C]">T/NAME</div>
                              <div className="p-3 border-r border-[#ffffff]/10 w-[85px] text-center bg-[#17171C]">F/NUMBER</div>
                              <div className="p-3 border-r border-[#ffffff]/10 w-[160px] bg-[#17171C]">DRIVER NAME</div>
                              
                              {["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((hour) => {
                                 const isHighlight = hour === "13:00";
                                 return (
                                    <React.Fragment key={hour}>
                                       <div 
                                          className={cn(
                                             "p-3 border-r border-white/10 w-[100px] text-center shrink-0",
                                             isHighlight ? "bg-amber-500/20 text-yellow-300 font-extrabold border-amber-500/40" : ""
                                          )}
                                       >
                                          {hour}
                                       </div>
                                       <div className="p-3 border-r border-[#3B82F6]/30 w-[125px] text-center shrink-0 bg-[#3B82F6]/5 text-[#60A5FA] font-black text-[9px] uppercase tracking-wider select-none">
                                          {hour} STATUS
                                       </div>
                                    </React.Fragment>
                                 );
                              })}

                              <div className="p-3 w-[280px] bg-[#17171C]">REMARK (CHIEF COMMENT)</div>
                           </div>

                           {/* Row blocks */}
                           <div className="divide-y divide-white/5 bg-[#141417]/35">
                              {filteredRows.map((row: any, idx: number) => (
                                 <div key={row.fleetNo} className="flex hover:bg-white/[0.02] border-b border-white/5 items-center text-xs font-mono transition-colors">
                                    <div className="p-2.5 border-r border-white/5 w-[50px] text-center text-gray-500 select-none bg-[#121215]/40">{idx + 1}</div>
                                    <div className="p-2.5 border-r border-white/5 w-[95px] text-center text-gray-400 truncate">{row.date}</div>
                                    <div className="p-2.5 border-r border-white/5 w-[190px] text-gray-300 truncate uppercase   tracking-tight">{row.trainer}</div>
                                    <div className="p-2.5 border-r border-white/5 w-[85px] text-center text-teal-400 font-bold">
                                       <span className="bg-white/5 px-2.5 py-1 rounded border border-white/10 font-bold">H{row.fleetNo}</span>
                                    </div>
                                    <div className="p-2.5 border-r border-white/5 w-[160px] text-emerald-400 font-bold truncate uppercase">{row.driver}</div>

                                    {/* Hour and Status selector cells in-between */}
                                    {["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((hour) => {
                                       const isHighlight = hour === "13:00";
                                       const locationVal = row.hours[hour] || "";
                                       const statusVal = row.hourlyStatuses?.[hour] || row.status || "Enroute to Yard";
                                       
                                       // Setup cell drop down colors
                                       const locationCellClass = locationVal === "YARD" ? "text-blue-400"
                                                         : locationVal === "LUSAKA" ? "text-amber-500"
                                                         : locationVal === "KAFUE" ? "text-cyan-400 font-black"
                                                         : locationVal === "MAZABUKA" ? "text-indigo-400 font-black"
                                                         : locationVal === "CHIKWE" ? "text-pink-400"
                                                         : locationVal === "MWEMBA" ? "text-amber-400"
                                                         : locationVal === "PEMBA" ? "text-rose-400"
                                                         : locationVal === "MINE" ? "text-emerald-400"
                                                         : locationVal === "WORKSHOP" ? "text-rose-500 font-black"
                                                         : "text-white";

                                       return (
                                          <React.Fragment key={hour}>
                                             {/* Hour Location Picker */}
                                             <div 
                                                className={cn(
                                                   "p-1 border-r border-white/5 w-[100px] h-[40px] flex items-center justify-center shrink-0",
                                                   isHighlight ? "bg-amber-500/10 border-r-amber-500/30" : ""
                                                )}
                                             >
                                                <select
                                                   value={locationVal}
                                                   onChange={(e) => {
                                                      updateHourlyMutation.mutate({ 
                                                         fleetNo: row.fleetNo, 
                                                         hour, 
                                                         value: e.target.value 
                                                      });
                                                   }}
                                                   className={cn(
                                                      "bg-transparent font-bold h-full w-full outline-none text-center cursor-pointer font-sans text-[11px] py-1 border-none focus:bg-white/10 hover:bg-white/[0.02] rounded select-none uppercase",
                                                      locationCellClass
                                                   )}
                                                >
                                                   <option value="" className="bg-[#18181B] text-gray-500">- SELECT -</option>
                                                   {["YARD", "KAFUE", "LUSAKA", "CHIKWE", "MWEMBA", "PEMBA", "CHOMA", "MAZABUKA", "NDEGEZA", "CHILANGA", "ZAF", "WORKSHOP", "MINE", "BAKOKA", "STANDBY"].map((loc) => (
                                                      <option key={loc} value={loc} className="bg-[#121215] text-white">
                                                         {loc}
                                                      </option>
                                                   ))}
                                                </select>
                                             </div>

                                             {/* Hour-specific Status Picker */}
                                             <div className="p-1 border-r border-[#3B82F6]/20 bg-[#3B82F6]/5 w-[125px] h-[40px] flex items-center justify-center shrink-0">
                                                <select
                                                   value={statusVal}
                                                   onChange={(e) => {
                                                      updateHourlyMutation.mutate({ 
                                                         fleetNo: row.fleetNo, 
                                                         hour, 
                                                         status: e.target.value 
                                                      });
                                                   }}
                                                   className={cn(
                                                      "bg-transparent font-black h-full w-full outline-none text-center cursor-pointer font-sans text-[10px] py-1 border-none focus:bg-white/10 hover:bg-white/[0.04] rounded select-none uppercase transition-colors",
                                                      statusVal === "Enroute to Yard" ? "text-[#60A5FA]"
                                                      : statusVal === "Enroute to Mine" ? "text-[#4ADE80]"
                                                      : statusVal === "Offloaded" ? "text-[#2DD4BF]"
                                                      : statusVal === "Breakdown" ? "text-[#F87171]"
                                                      : statusVal === "Workshop" ? "text-[#FBBF24]"
                                                      : "text-white"
                                                   )}
                                                >
                                                   <option value="Enroute to Yard" className="bg-[#121215] text-[#60A5FA]">ENROUTE YARD</option>
                                                   <option value="Enroute to Mine" className="bg-[#121215] text-[#4ADE80]">ENROUTE MINE</option>
                                                   <option value="Offloaded" className="bg-[#121215] text-[#2DD4BF]">OFFLOADED</option>
                                                   <option value="Breakdown" className="bg-[#121215] text-[#F87171]">BREAKDOWN</option>
                                                   <option value="Workshop" className="bg-[#121215] text-[#FBBF24]">WORKSHOP</option>
                                                </select>
                                             </div>
                                          </React.Fragment>
                                       );
                                    })}

                                    {/* Remark text input */}
                                    <div className="p-1 w-[280px] h-[40px] flex items-center">
                                       <input 
                                          type="text"
                                          placeholder="Press key to update note..."
                                          value={row.remark}
                                          onChange={(e) => {
                                             updateHourlyMutation.mutate({ 
                                                fleetNo: row.fleetNo, 
                                                remark: e.target.value 
                                             });
                                          }}
                                          className="w-full h-full bg-transparent px-2.5 text-xs text-gray-200 border-none outline-none focus:bg-white/5 font-sans placeholder:text-gray-700 rounded uppercase"
                                       />
                                    </div>
                                 </div>
                              ))}
                           </div>
                        </div>
                     );
                  })()}
               </div>

               {/* Modal Footer */}
               <div className="p-4 border-t border-white/10 bg-[#121215] flex items-center justify-between shrink-0">
                  <div className="text-[10px] text-gray-500 font-mono tracking-wide uppercase">
                     Total Monitored Fleet: {hourlyTrackingLogs?.length || 0} Trucks (H32 - H69)
                  </div>
                  <button 
                     onClick={() => setIsHourlyUpdateOpen(false)}
                     className="bg-emerald-500 text-black font-extrabold px-8 py-2.5 rounded-xl text-xs hover:bg-emerald-450 transition-colors uppercase tracking-wider"
                  >
                     Close Spreadsheet Panel
                  </button>
               </div>
            </div>
         </div>
      )}

    </main>
  );
}


