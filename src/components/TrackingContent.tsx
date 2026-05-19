import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Search, Plus, MapPin, MessageSquare, Clock, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const statusOptions = [
  "Enroute to the yard",
  "Enroute to the mine",
  "Offloaded",
  "Breakdown",
  "Workshop",
  "Loading",
  "Standby"
];

export function TrackingContent() {
  const queryClient = useQueryClient();
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [formData, setFormData] = useState({
    location: '',
    status: 'Enroute to the mine',
    comment: ''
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

  const updateMutation = useMutation({
    mutationFn: async (newLog: any) => {
      const res = await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLog)
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
      setIsUpdating(false);
      setSelectedVehicle(null);
      setFormData({ location: '', status: 'Enroute to the mine', comment: '' });
    }
  });

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    updateMutation.mutate({
      vehicleId: selectedVehicle.id,
      driver: selectedVehicle.driver,
      ...formData
    });
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
        <div className="flex items-center text-sm font-medium text-text-muted">
          <span>Kinetic Labs</span>
          <span className="mx-2">/</span>
          <span className="text-text-bright">Fleet Tracking</span>
        </div>
        <button 
          onClick={() => setIsUpdating(!isUpdating)}
          className="bg-text-bright text-bg-base px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity"
        >
          <Plus size={16} /> New Movement Update
        </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        {/* Left Panel: Active Fleet Status */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex items-center justify-between bg-bg-surface border border-border-subtle p-4 rounded-xl">
             <h3 className="text-sm font-bold text-text-bright">Recent Movements</h3>
             <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[10px] text-text-muted uppercase font-mono tracking-widest">Live Updates</span>
             </div>
          </div>

          <div className="space-y-4">
            {loadingLogs ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="animate-spin text-text-muted" />
              </div>
            ) : (
              logs
                ?.filter((log: any) => {
                  const num = parseInt(log.vehicleId.replace('H', ''), 10);
                  return num >= 32 && num <= 69;
                })
                .map((log: any) => (
                <div key={log.id} className="bg-bg-surface border border-border-subtle rounded-2xl p-5 hover:border-border-subtle/80 transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-bg-sidebar border border-border-subtle flex items-center justify-center text-text-bright font-mono font-bold text-xs uppercase">
                        {log.vehicleId}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-text-bright">{log.driver}</div>
                        <div className="text-[10px] text-text-muted font-mono">{new Date(log.timestamp).toLocaleTimeString()} • {new Date(log.timestamp).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      {log.status}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl flex items-center gap-3">
                       <MapPin size={16} className="text-text-muted" />
                       <div className="text-xs">
                          <div className="text-[10px] text-text-muted uppercase font-bold mb-0.5">Last Location</div>
                          <div className="text-text-bright truncate max-w-[150px]">{log.location}</div>
                       </div>
                    </div>
                    <div className="bg-bg-sidebar border border-border-subtle p-3 rounded-xl flex items-center gap-3">
                       <MessageSquare size={16} className="text-text-muted" />
                       <div className="text-xs">
                          <div className="text-[10px] text-text-muted uppercase font-bold mb-0.5">Officer Comment</div>
                          <div className="text-text-bright truncate max-w-[150px]">{log.comment}</div>
                       </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel: Update Form or Vehicle List */}
        {isUpdating ? (
          <div className="w-full md:w-[400px] border-l border-border-subtle bg-bg-sidebar p-6 overflow-y-auto">
             <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-text-bright">Post Update</h3>
                <button 
                  onClick={() => { setIsUpdating(false); setSelectedVehicle(null); }}
                  className="text-text-muted hover:text-text-bright text-xs underline font-medium"
                >
                  Cancel
                </button>
             </div>

             {!selectedVehicle ? (
               <div className="space-y-4">
                 <div className="text-xs text-text-muted mb-2 uppercase font-bold tracking-widest px-1">Select Vehicle from Fleet</div>
                 <div className="relative mb-6">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input 
                      placeholder="Search H-series..." 
                      className="w-full bg-bg-surface border border-border-subtle rounded-xl py-2 pl-9 pr-4 text-xs text-text-bright focus:border-emerald-500/50 outline-none"
                    />
                 </div>
                 <div className="grid grid-cols-2 gap-2">
                   {loadingVehicles ? <Loader2 className="animate-spin text-text-muted mx-auto col-span-2" /> : vehicles
                    ?.filter((v: any) => {
                      const num = parseInt(v.id.replace('H', ''), 10);
                      return num >= 32 && num <= 69;
                    })
                    .map((v: any) => (
                     <button 
                      key={v.id}
                      onClick={() => setSelectedVehicle(v)}
                      className="p-3 bg-bg-surface border border-border-subtle rounded-xl hover:bg-border-subtle text-left transition-colors"
                     >
                       <div className="text-xs font-mono font-bold text-text-bright">{v.id}</div>
                       <div className="text-[10px] text-text-muted truncate">{v.driver}</div>
                     </button>
                   ))}
                 </div>
               </div>
             ) : (
               <form onSubmit={handleUpdate} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="flex items-center gap-4 bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-2xl mb-8">
                     <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center text-bg-sidebar font-bold">{selectedVehicle.id}</div>
                     <div>
                        <div className="text-sm font-bold text-text-bright">{selectedVehicle.driver}</div>
                        <div className="text-xs text-text-muted italic">{selectedVehicle.status}</div>
                     </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-text-muted uppercase tracking-widest px-1">Current Location</label>
                    <input 
                      required
                      value={formData.location}
                      onChange={e => setFormData({...formData, location: e.target.value})}
                      placeholder="e.g. Mazabuka Junction"
                      className="w-full bg-bg-surface border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-emerald-500/50 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-text-muted uppercase tracking-widest px-1">Status Category</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value})}
                      className="w-full bg-bg-surface border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-emerald-500/50 outline-none"
                    >
                      {statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-text-muted uppercase tracking-widest px-1">Officer's Comment</label>
                    <textarea 
                      required
                      rows={4}
                      value={formData.comment}
                      onChange={e => setFormData({...formData, comment: e.target.value})}
                      placeholder="Details about the movement, delays, or issues..."
                      className="w-full bg-bg-surface border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-emerald-500/50 outline-none resize-none"
                    />
                  </div>

                  <button 
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="w-full bg-text-bright text-bg-base font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
                  >
                    {updateMutation.isPending ? <Loader2 size={18} className="animate-spin" /> : <>Update Fleet Position <ArrowRight size={18} /></>}
                  </button>
                  
                  <button 
                    type="button"
                    onClick={() => setSelectedVehicle(null)}
                    className="w-full text-text-muted text-xs font-medium hover:text-text-bright transition-colors"
                  >
                    Back to Selection
                  </button>
               </form>
             )}
          </div>
        ) : (
          <div className="w-full md:w-[350px] border-l border-border-subtle bg-bg-sidebar p-6 overflow-y-auto hidden lg:block">
            <h3 className="font-bold text-text-bright mb-6">Tracking Timeline</h3>
            <div className="relative border-l-2 border-border-subtle ml-4 space-y-8 pb-8">
               {[1, 2, 3].map((_, i) => (
                 <div key={i} className="relative pl-8">
                    <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-bg-sidebar border-2 border-emerald-500" />
                    <div className="text-[10px] text-text-muted mb-1 uppercase font-mono tracking-widest">0{i+8}:00 AM update</div>
                    <div className="text-xs bg-bg-surface border border-border-subtle p-3 rounded-xl text-text-muted italic">
                      Scheduled hourly fleet sweep initiated. All H-series units being contacted for GPS verification.
                    </div>
                 </div>
               ))}
            </div>
            
            <div className="mt-8 p-5 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
               <div className="flex items-center gap-3 mb-3">
                  <CheckCircle2 size={18} className="text-emerald-500" />
                  <span className="text-xs font-bold text-text-bright">Officer Guidelines</span>
               </div>
               <p className="text-[10px] text-text-muted leading-relaxed">
                 1. Contact driver via voice or satellite before each position update. <br/><br/>
                 2. Verify odometer reading if possible. <br/><br/>
                 3. Note any suspicious idle time or fuel deviations.
               </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function ArrowRight({ size, className }: { size?: number, className?: string }) {
  return (
    <svg 
      width={size || 24} 
      height={size || 24} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}
