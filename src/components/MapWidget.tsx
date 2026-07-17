import { Search, Eye, Plus, Minus, Maximize2, Truck, Fuel, Wrench, AlertTriangle, MapPin } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const statusStyles: Record<string, { color: string; icon: any }> = {
  "Enroute to Yard": { color: "bg-blue-500/20 text-blue-300 border-blue-500/30", icon: MapPin },
  "Enroute to Mine": { color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30", icon: MapPin },
  "Loaded": { color: "bg-teal-500/20 text-teal-300 border-teal-500/30", icon: Truck },
  "Offloaded": { color: "bg-teal-500/20 text-teal-300 border-teal-500/30", icon: Truck },
  "In the Yard": { color: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30", icon: MapPin },
  "Breakdown": { color: "bg-red-500/20 text-red-300 border-red-500/30", icon: AlertTriangle },
  "Workshop": { color: "bg-amber-500/20 text-amber-300 border-amber-500/30", icon: Wrench },
  "Out of Fuel": { color: "bg-orange-500/20 text-orange-300 border-orange-500/30", icon: Fuel },
};

function getFuelIcon(fuel: number) {
  if (fuel <= 5) return Fuel;
  return null;
}

const locationCoords: Record<string, { lat: number; lng: number }> = {
  'Kafue Junction': { lat: 38, lng: 42 },
  'Monze': { lat: 45, lng: 35 },
  'Lusaka Bypass': { lat: 52, lng: 58 },
  'Mazabuka Junction': { lat: 48, lng: 50 },
  'Mazabuka': { lat: 50, lng: 52 },
  'Ndegeza': { lat: 55, lng: 65 },
  'Chikankanta': { lat: 42, lng: 30 },
  'Maamba Mine': { lat: 35, lng: 25 },
  'Urea Plant': { lat: 58, lng: 70 },
  'Marcopolo': { lat: 62, lng: 75 },
  'Mazabuka Hub': { lat: 50, lng: 55 },
  'Central Workshop': { lat: 30, lng: 45 },
  'Bypass KM 45': { lat: 40, lng: 40 },
};

function getVehicleCoords(v: any): { lat: number; lng: number } | null {
  if (v.location && locationCoords[v.location]) return locationCoords[v.location];
  if (v.offload_location && locationCoords[v.offload_location]) return locationCoords[v.offload_location];
  return null;
}

export function MapWidget({ vehicles }: { vehicles: any[] }) {
  return (
    <div className="relative w-full h-[400px] rounded-2xl bg-bg-surface border border-border-subtle overflow-hidden group">
      {/* Map Background */}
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
            placeholder="Search fleet..." 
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

      {/* Vehicle Markers */}
      {(vehicles || []).map((v: any) => {
        const style = statusStyles[v.status] || { color: "bg-border-subtle/50 text-text-bright border-border-subtle", icon: Truck };
        const Icon = style.icon;
        const coords = getVehicleCoords(v);
        const FuelIcon = getFuelIcon(v.fuel);
        if (!coords) return null;
        return (
          <div 
            key={v.id} 
            className={cn(
              "absolute flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-medium backdrop-blur-md whitespace-nowrap z-0 hover:z-20 transition-transform hover:scale-105 cursor-pointer shadow-xl",
              style.color
            )}
            style={{ top: `${coords.lat}%`, left: `${coords.lng}%`, transform: 'translate(-50%, -50%)' }}
          >
            <Icon size={10} />
            <span className="font-bold">{v.id}</span>
            <span className="opacity-75">{v.status}</span>
            {FuelIcon && <FuelIcon size={10} className="text-orange-400" />}
          </div>
        );
      })}

      {/* Bottom Left Stats */}
      <div className="absolute bottom-4 left-4 z-10 text-xs font-mono tracking-wide text-text-muted space-y-1.5 p-3 rounded-xl bg-bg-surface/80 backdrop-blur-md border border-border-subtle">
        <div>Active Fleet: <span className="text-text-bright ml-2">{vehicles?.length || 0}</span></div>
        <div>In the Yard: <span className="text-indigo-400 ml-2">{vehicles?.filter((v: any) => v.status === 'In the Yard').length || 0}</span></div>
        <div>Enroute to Mine: <span className="text-emerald-400 ml-2">{vehicles?.filter((v: any) => v.status === 'Enroute to Mine').length || 0}</span></div>
        <div>Enroute to Yard: <span className="text-blue-400 ml-2">{vehicles?.filter((v: any) => v.status === 'Enroute to Yard').length || 0}</span></div>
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
