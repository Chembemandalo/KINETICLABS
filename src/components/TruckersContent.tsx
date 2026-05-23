import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search, Car, AlertTriangle, Droplet, Hash, ChevronRight, User, Truck, Phone, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

// Generate some fake driver stats since the API only returns vehicles
const generateDriverStats = (driverName: string) => {
   // A simple hash function to get somewhat deterministic numbers per driver
   let hash = 0;
   for (let i = 0; i < driverName.length; i++) {
      hash = driverName.charCodeAt(i) + ((hash << 5) - hash);
   }
   
   return {
      tripsMade: Math.abs(hash % 150) + 10,
      coalOffloads: Math.abs(hash % 50) + 5,
      buildingMaterialOffloads: Math.abs(hash % 80) + 2,
      breakdowns: Math.abs(hash % 5),
      outOfFuel: Math.abs(hash % 3),
      rating: ((Math.abs(hash % 20) + 80) / 20).toFixed(1) // 4.0 to 5.0
   };
};

export function TruckersContent() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDriver, setSelectedDriver] = useState<any | null>(null);

  const { data: vehicles, isLoading } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const res = await fetch('/api/vehicles');
      if (!res.ok) throw new Error('Failed to fetch vehicles');
      return res.json();
    }
  });

  const driversMap = new Map();
  vehicles?.forEach((v: any) => {
     if (v.driver) {
        if (!driversMap.has(v.driver)) {
           const stats = generateDriverStats(v.driver);
           driversMap.set(v.driver, {
              name: v.driver,
              phone: v.driverDetails?.phone || "+260 97 " + Math.floor(1000000 + Math.random() * 9000000),
              nrc: v.driverDetails?.nrc || "123456/78/9",
              fleet: [v],
              stats
           });
        } else {
           const existing = driversMap.get(v.driver);
           if (!existing.fleet.find((f: any) => f.id === v.id)) {
               existing.fleet.push(v);
           }
        }
     }
  });

  const allDrivers = Array.from(driversMap.values());
  const filteredDrivers = allDrivers.filter(d => 
     d.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
     d.fleet.some((f: any) => f.id.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <main className="flex-1 flex flex-col h-full bg-[#0E0E11] text-gray-300 overflow-hidden relative">
      <header className="px-6 py-5 border-b border-white/5 space-y-4 shrink-0">
        <div className="flex items-center justify-between">
            <div className="flex items-center text-sm font-medium text-gray-500">
              <span>Kinetic Labs</span>
              <span className="mx-2">/</span>
              <span className="text-white">TRUCKERS & DRIVERS</span>
            </div>
            
            <div className="flex gap-4">
               <div className="relative flex items-center w-[250px]">
                  <Search size={14} className="absolute left-3 text-gray-400" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search Driver or Fleet ID..."
                    className="w-full bg-[#18181B] border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:border-white/30 outline-none"
                  />
               </div>
            </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        {/* Left Side: Drivers List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 border-r border-white/5">
           <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-white">Active Drivers</h2>
              <div className="text-xs font-mono text-gray-500 bg-white/5 px-3 py-1 rounded-full border border-white/10">
                 TOTAL: {allDrivers.length}
              </div>
           </div>

           {isLoading ? (
              <div className="flex h-40 items-center justify-center">
                 <Loader2 className="animate-spin text-gray-500" />
              </div>
           ) : filteredDrivers.length === 0 ? (
              <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                 No drivers found.
              </div>
           ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                 {filteredDrivers.map(driver => (
                    <button 
                       key={driver.name}
                       onClick={() => setSelectedDriver(driver)}
                       className={cn(
                          "bg-[#18181B] border border-white/10 rounded-2xl p-5 hover:border-emerald-500/50 hover:bg-white/5 transition-all text-left group",
                          selectedDriver?.name === driver.name ? "border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-500/5" : ""
                       )}
                    >
                       <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                             <div className="w-12 h-12 rounded-full bg-[#0E0E11] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${driver.name}`} alt={driver.name} className="w-10 h-10 object-cover" />
                             </div>
                             <div>
                                <h3 className="font-bold text-white group-hover:text-emerald-400 transition-colors">{driver.name}</h3>
                                <div className="text-[10px] text-gray-500 font-mono mt-0.5">{driver.phone}</div>
                             </div>
                          </div>
                          <ChevronRight size={16} className="text-gray-600 group-hover:text-emerald-400 transition-colors" />
                       </div>
                       
                       <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/5">
                          <div className="bg-[#0E0E11] rounded-xl p-2 border border-white/5">
                             <div className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mb-1 flex items-center gap-1">
                                <Truck size={10} /> Assigned
                             </div>
                             <div className="text-xs text-gray-300 font-mono">
                                {driver.fleet.map((f: any) => f.id).join(', ')}
                             </div>
                          </div>
                          <div className="bg-[#0E0E11] rounded-xl p-2 border border-white/5">
                             <div className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mb-1 flex items-center gap-1">
                                <CheckCircle2 size={10} /> Rating
                             </div>
                             <div className="text-xs text-gray-300 font-mono font-bold text-emerald-400">
                                ⭐ {driver.stats.rating}
                             </div>
                          </div>
                       </div>
                    </button>
                 ))}
              </div>
           )}
        </div>

        {/* Right Side: Driver Profile Detail */}
        {selectedDriver ? (
           <div className="w-full md:w-[350px] lg:w-[450px] bg-[#121215] shrink-0 overflow-y-auto animate-in slide-in-from-right-4 duration-300 flex flex-col">
              <div className="p-8 border-b border-white/5 flex flex-col items-center text-center">
                 <div className="w-24 h-24 rounded-full bg-[#18181B] border-4 border-[#0E0E11] shadow-2xl flex items-center justify-center overflow-hidden mb-4 relative">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedDriver.name}`} alt={selectedDriver.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-full" />
                 </div>
                 <h2 className="text-xl font-bold text-white">{selectedDriver.name}</h2>
                 <div className="flex items-center justify-center gap-3 mt-2 text-xs text-gray-400 font-mono">
                    <span className="flex items-center gap-1"><Phone size={12} /> {selectedDriver.phone}</span>
                    <span>•</span>
                    <span>NRC: {selectedDriver.nrc}</span>
                 </div>
                 <div className="mt-4 px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] uppercase tracking-widest font-bold">
                    Active Status
                 </div>
              </div>

              <div className="p-6 space-y-6 flex-1">
                 {/* Assigned Fleet */}
                 <div>
                    <h3 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                       <Truck size={12} /> Assigned Fleet
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                       {selectedDriver.fleet.map((v: any) => (
                          <div key={v.id} className="bg-[#18181B] border border-white/10 p-3 rounded-xl flex items-center justify-between">
                             <div className="font-bold font-mono text-emerald-400 text-sm">{v.id}</div>
                             <div className="text-[9px] uppercase bg-white/5 px-2 py-0.5 rounded text-gray-300 border border-white/5">{v.status || "Unknown"}</div>
                          </div>
                       ))}
                    </div>
                 </div>

                 {/* Performance Matrix */}
                 <div>
                    <h3 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                       <Hash size={12} /> Performance Matrix
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                       <div className="bg-[#18181B] border border-white/10 p-4 rounded-xl text-center">
                          <div className="text-3xl font-black text-white font-mono leading-none mb-2">{selectedDriver.stats.coalOffloads}</div>
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Coal Offloads</div>
                       </div>
                       <div className="bg-[#18181B] border border-white/10 p-4 rounded-xl text-center">
                          <div className="text-3xl font-black text-white font-mono leading-none mb-2">{selectedDriver.stats.buildingMaterialOffloads}</div>
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Material Offloads</div>
                       </div>
                       <div className="col-span-2 bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl flex items-center justify-between">
                          <div className="text-[10px] text-emerald-500 uppercase tracking-widest font-bold">Total Trips Completed</div>
                          <div className="text-xl font-bold text-emerald-400 font-mono">{selectedDriver.stats.tripsMade}</div>
                       </div>
                    </div>
                 </div>

                 {/* Incidents & Issues */}
                 <div>
                    <h3 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                       <AlertTriangle size={12} /> Incidents & Flags
                    </h3>
                    <div className="space-y-3">
                       <div className="bg-[#18181B] border border-white/10 p-4 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center">
                                <AlertTriangle size={16} />
                             </div>
                             <div>
                                <div className="text-sm font-bold text-white">Breakdowns</div>
                                <div className="text-[10px] text-gray-500">Total vehicle breakdowns</div>
                             </div>
                          </div>
                          <div className="text-xl font-bold font-mono text-orange-400">{selectedDriver.stats.breakdowns}</div>
                       </div>
                       
                       <div className="bg-[#18181B] border border-white/10 p-4 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center">
                                <Droplet size={16} />
                             </div>
                             <div>
                                <div className="text-sm font-bold text-white">Fuel Depletions</div>
                                <div className="text-[10px] text-gray-500">Run out of fuel enroute</div>
                             </div>
                          </div>
                          <div className="text-xl font-bold font-mono text-red-400">{selectedDriver.stats.outOfFuel}</div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        ) : (
           <div className="hidden lg:flex w-full md:w-[350px] lg:w-[450px] bg-[#121215] shrink-0 items-center justify-center border-l border-white/5">
              <div className="text-center space-y-4 opacity-50">
                 <div className="w-20 h-20 bg-[#18181B] rounded-full border border-white/10 flex items-center justify-center mx-auto text-gray-500">
                    <User size={32} />
                 </div>
                 <div>
                    <h3 className="font-bold text-white mb-1">No Profile Selected</h3>
                    <p className="text-xs text-gray-400 max-w-[200px] mx-auto">Click on a driver card to view their complete performance profile.</p>
                 </div>
              </div>
           </div>
        )}
      </div>
    </main>
  );
}
