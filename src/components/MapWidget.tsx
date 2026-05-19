import { Search, Eye, Plus, Minus, Maximize2, Box } from 'lucide-react';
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
  "Delayed": "bg-status-delayed/10 text-status-delayed border-status-delayed/20"
};

export function MapWidget({ data }: { data: any }) {
  return (
    <div className="relative w-full h-[400px] rounded-2xl bg-bg-surface border border-border-subtle overflow-hidden group">
      {/* Fake Map Background */}
      <div 
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(circle at 70% 30%, rgba(33,150,243,0.1) 0%, transparent 60%),
            linear-gradient(45deg, transparent 48%, rgba(255,255,255,0.03) 49%, rgba(255,255,255,0.03) 51%, transparent 52%),
            linear-gradient(-45deg, transparent 48%, rgba(255,255,255,0.03) 49%, rgba(255,255,255,0.03) 51%, transparent 52%)
          `,
          backgroundSize: '100% 100%, 60px 60px, 60px 60px'
        }}
      >
        {/* Fake abstract geography shapes */}
        <div className="absolute top-[20%] left-[60%] w-[120%] h-[40px] bg-blue-500/10 -rotate-45" />
        <div className="absolute top-[30%] left-[20%] w-[100px] h-[60px] bg-green-500/5 -rotate-12" />
        <div className="absolute bottom-[20%] right-[20%] w-[150px] h-[80px] bg-green-500/10 -rotate-6" />
      </div>

      {/* Overlays / Search */}
      <div className="absolute top-4 left-4 flex items-center gap-2 z-10">
        <div className="relative bg-bg-surface/80 backdrop-blur-md rounded-xl border border-border-subtle flex items-center w-[250px] overflow-hidden">
          <Search size={16} className="absolute left-3 text-text-muted" />
          <input 
            type="text" 
            placeholder="Search" 
            className="bg-transparent border-none outline-none text-sm px-10 py-2.5 w-full text-text-bright placeholder-text-muted" 
          />
        </div>
        <button className="bg-bg-surface/80 backdrop-blur-md p-2.5 rounded-xl border border-border-subtle text-text-muted hover:text-text-bright transition">
          <Eye size={18} />
        </button>
      </div>

      {/* Fullscreen icon */}
      <div className="absolute top-4 right-4 z-10">
         <button className="bg-bg-surface/80 backdrop-blur-md p-2 rounded-lg border border-border-subtle text-text-muted hover:text-text-bright transition">
            <Maximize2 size={16} />
         </button>
      </div>

      {/* Markers */}
      {data.shipments.map((s: any, i: number) => (
        <div 
          key={i} 
          className={cn(
            "absolute flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-medium backdrop-blur-md whitespace-nowrap z-0 hover:z-20 transition-transform hover:scale-105 cursor-pointer shadow-xl",
            statusColors[s.status] || "bg-border-subtle/50 text-text-bright border-border-subtle"
          )}
          style={{ top: `${s.lat}%`, left: `${s.lng}%`, transform: 'translate(-50%, -50%)' }}
        >
          <Box size={12} className="opacity-70" />
          <span className="opacity-75">{s.id}</span>
          <span>{s.status}</span>
        </div>
      ))}

      {/* Bottom Left Stats */}
      <div className="absolute bottom-4 left-4 z-10 text-xs font-mono tracking-wide text-text-muted space-y-1.5 p-3 rounded-xl bg-bg-surface/80 backdrop-blur-md border border-border-subtle">
        <div>Delivered Today: <span className="text-text-bright ml-2">{data.deliveredToday}</span></div>
        <div>In Transit Today: <span className="text-text-bright ml-2">{data.inTransitToday}</span></div>
        <div>On-Time Rate Today (%): <span className="text-text-bright ml-2">{data.onTimeRate}%</span></div>
      </div>

      {/* Controls Bottom Right */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1 z-10">
        <button className="bg-bg-surface/80 backdrop-blur-md p-2 rounded-lg border border-border-subtle text-text-muted hover:text-text-bright transition">
          <Plus size={16} />
        </button>
        <button className="bg-bg-surface/80 backdrop-blur-md p-2 rounded-lg border border-border-subtle text-text-muted hover:text-text-bright transition">
          <Minus size={16} />
        </button>
      </div>
    </div>
  );
}
