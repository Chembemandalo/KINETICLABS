import { useQuery } from '@tanstack/react-query';
import { Loader2, Search, Filter } from 'lucide-react';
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
          <span className="text-text-muted">Dashboard</span>
          <span className="mx-2 text-text-muted">/</span>
          <span className="text-text-bright">Vehicles</span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
        <div className="bg-bg-surface border border-border-subtle rounded-xl flex flex-col overflow-hidden h-full">
          <div className="p-4 border-b border-border-subtle flex justify-between items-center">
            <h4 className="text-xs font-semibold uppercase tracking-wider">Fleet Registry</h4>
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
                Filter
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
                <thead className="bg-bg-sidebar text-text-muted uppercase text-[10px] sticky top-0 z-10 shadow-sm shadow-[#0c0c0e]">
                  <tr>
                    <th className="p-4 font-normal">Vehicle ID</th>
                    <th className="p-4 font-normal">Assigned Driver</th>
                    <th className="p-4 font-normal">Status</th>
                    <th className="p-4 font-normal">Last Maintenance</th>
                    <th className="p-4 font-normal">Telemetry Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data
                    .filter((v: any) => {
                      const num = parseInt(v.id.replace('H', ''), 10);
                      return num >= 32 && num <= 69;
                    })
                    .map((vehicle: any) => (
                    <tr key={vehicle.id} className="hover:bg-border-subtle/30 transition-colors">
                      <td className="p-4 font-mono text-text-bright">{vehicle.id}</td>
                      <td className="p-4">{vehicle.driver}</td>
                      <td className="p-4">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] border",
                          statusColors[vehicle.status] || "bg-border-subtle/50 text-text-bright border-border-subtle"
                        )}>
                          {vehicle.status}
                        </span>
                      </td>
                      <td className="p-4 text-text-muted">{vehicle.lastMaintenance}</td>
                      <td className="p-4 flex gap-4 text-text-muted">
                        <div>
                          Fuel: <span className="text-text-bright font-mono">{vehicle.telemetry.fuel}%</span>
                        </div>
                        <div>
                          Speed: <span className="text-text-bright font-mono">{vehicle.telemetry.speed} km/h</span>
                        </div>
                        <div>
                          Odo: <span className="text-text-bright font-mono">{(vehicle.telemetry.mileage).toLocaleString()} km</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
