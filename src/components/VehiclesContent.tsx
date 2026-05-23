import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search, Filter, Truck, User, ArrowRight, X, Phone, FileText, Hash, Route } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const statusColors: Record<string, string> = {
  "Delivered": "bg-status-delivered/10 text-status-delivered border-status-delivered/20",
  "Loading": "bg-status-loading/10 text-status-loading border-status-loading/20",
  "In Transit": "bg-status-intransit/10 text-status-intransit border-status-intransit/20",
  "Cancelled": "bg-status-cancelled/10 text-status-cancelled border-status-cancelled/20",
  "Delayed": "bg-status-delayed/10 text-status-delayed border-status-delayed/20",
  "Workshop": "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  "Standby": "bg-blue-500/10 text-blue-400 border-blue-500/20"
};

export function VehiclesContent() {
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const res = await fetch('/api/vehicles');
      if (!res.ok) throw new Error('Failed to fetch vehicles data');
      return res.json();
    }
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
                  placeholder="Search vehicle..." 
                  className="bg-transparent border-none outline-none text-xs px-8 py-2 w-full text-text-bright placeholder-text-muted" 
                />
              </div>
              <button className="bg-bg-sidebar/80 flex items-center justify-center gap-2 backdrop-blur-md px-3 rounded-xl border border-border-subtle text-text-muted hover:text-text-bright transition text-xs">
                <Filter size={14} />
              </button>
            </div>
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
                    <th className="p-4 font-normal">Vehicle ID</th>
                    <th className="p-4 font-normal">Assigned Driver</th>
                    <th className="p-4 font-normal">Status</th>
                    <th className="p-4 font-normal hidden lg:table-cell">Telemetry</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data
                    .filter((v: any) => {
                      const num = parseInt(v.id.replace('H', ''), 10);
                      return num >= 32 && num <= 69;
                    })
                    .map((vehicle: any) => (
                    <tr 
                      key={vehicle.id} 
                      onClick={() => setSelectedVehicle(vehicle)}
                      className={cn(
                        "hover:bg-border-subtle/30 transition-colors cursor-pointer",
                        selectedVehicle?.id === vehicle.id ? "bg-border-subtle/50" : ""
                      )}
                    >
                      <td className="p-4 font-mono text-text-bright font-bold">{vehicle.id}</td>
                      <td className="p-4 text-text-muted">{vehicle.driver}</td>
                      <td className="p-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] border font-bold tracking-wider uppercase",
                          statusColors[vehicle.status] || "bg-border-subtle/50 text-text-bright border-border-subtle"
                        )}>
                          {vehicle.status}
                        </span>
                      </td>
                      <td className="p-4 hidden lg:table-cell text-text-muted font-mono text-[10px]">
                        Fuel: {vehicle.telemetry.fuel}% • Spd: {vehicle.telemetry.speed}km/h
                      </td>
                    </tr>
                  ))}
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
                <button onClick={() => setSelectedVehicle(null)} className="p-2 hover:bg-bg-sidebar rounded-full text-text-muted transition">
                   <X size={18} />
                </button>
             </div>

             <div className="p-6 space-y-8">
                {/* Driver Details */}
                <div className="space-y-4">
                   <div className="flex items-center gap-2 text-text-muted uppercase text-[10px] font-bold tracking-widest border-b border-border-subtle pb-2">
                     <User size={14} /> Driver Intelligence
                   </div>
                   
                   <div className="grid gap-3">
                      <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                         <div className="text-[10px] text-text-muted uppercase mb-1 font-bold">Full Name</div>
                         <div className="text-sm font-bold text-text-bright">{selectedVehicle.driver}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                           <div className="flex items-center gap-1.5 text-[10px] text-text-muted uppercase mb-1 font-bold">
                             <FileText size={12} /> National ID (NRC)
                           </div>
                           <div className="text-xs font-mono font-bold text-text-bright">{selectedVehicle.driverDetails?.nrc || "N/A"}</div>
                        </div>
                        <div className="bg-bg-sidebar p-3.5 rounded-xl border border-border-subtle">
                           <div className="flex items-center gap-1.5 text-[10px] text-text-muted uppercase mb-1 font-bold">
                             <Phone size={12} /> Contact Number
                           </div>
                           <div className="text-xs font-mono font-bold text-text-bright">{selectedVehicle.driverDetails?.phone || "N/A"}</div>
                        </div>
                      </div>
                   </div>
                </div>

                {/* Truck Details */}
                <div className="space-y-4">
                   <div className="flex items-center gap-2 text-text-muted uppercase text-[10px] font-bold tracking-widest border-b border-border-subtle pb-2">
                     <Truck size={14} /> Asset Specifications
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                      <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10 text-center">
                         <div className="text-[10px] text-emerald-500 uppercase mb-1 font-bold">Horse License</div>
                         <div className="text-sm font-black text-text-bright font-mono">{selectedVehicle.horse}</div>
                      </div>
                      <div className="bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 text-center">
                         <div className="text-[10px] text-blue-400 uppercase mb-1 font-bold">Trailer License</div>
                         <div className="text-sm font-black text-text-bright font-mono">{selectedVehicle.trailer || 'N/A'}</div>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 gap-3 mt-4">
                      <div className="bg-bg-sidebar p-4 rounded-xl border border-border-subtle flex flex-col items-center justify-center">
                         <Route size={20} className="text-text-muted mb-2" />
                         <div className="text-2xl font-black text-text-bright font-mono">{selectedVehicle.tripsMade || 0}</div>
                         <div className="text-[10px] text-text-muted uppercase font-bold mt-1 text-center">Total Trips Made</div>
                      </div>
                      <div className="bg-bg-sidebar p-4 rounded-xl border border-border-subtle flex flex-col items-center justify-center">
                         <Hash size={20} className="text-text-muted mb-2" />
                         <div className="text-2xl font-black text-text-bright font-mono">{selectedVehicle.offloadsMaterials || 0}</div>
                         <div className="text-[10px] text-text-muted uppercase font-bold mt-1 text-center">Materials Offloaded</div>
                      </div>
                   </div>
                </div>

                <div className="pt-4 mt-6 border-t border-border-subtle">
                  <button className="w-full bg-text-bright text-bg-base font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all">
                     View Complete Service History <ArrowRight size={16} />
                  </button>
                </div>
             </div>
          </div>
        )}
      </div>
    </main>
  );
}
