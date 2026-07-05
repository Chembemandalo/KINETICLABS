import { Truck, Fuel, Wrench, MapPin, AlertTriangle, Warehouse, Gauge, Shield } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

interface StatusWidgetProps {
  enrouteToYard: number;
  enrouteToMine: number;
  breakdown: number;
  workshop: number;
  outOfFuel: number;
  inYard: number;
  totalVehicles: number;
}

export function StatusWidget({ enrouteToYard, enrouteToMine, breakdown, workshop, outOfFuel, inYard, totalVehicles }: StatusWidgetProps) {
  const items = [
    { label: 'Enroute to Yard', count: enrouteToYard, icon: Warehouse, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
    { label: 'Enroute to Mine', count: enrouteToMine, icon: MapPin, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { label: 'In the Yard', count: inYard, icon: Shield, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
    { label: 'Breakdown', count: breakdown, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
    { label: 'Workshop', count: workshop, icon: Wrench, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    { label: 'Out of Fuel', count: outOfFuel, icon: Fuel, color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  ];

  const inTransit = enrouteToYard + enrouteToMine;
  const inactive = breakdown + workshop + outOfFuel;

  return (
    <div className="space-y-4">
      {/* Status Cards Grid */}
      <div className="grid grid-cols-2 gap-3">
        {items.map(item => {
          const Icon = item.icon;
          return (
            <div key={item.label} className={cn("rounded-2xl p-4 border flex flex-col items-center text-center", item.bg, item.border)}>
              <Icon size={20} className={cn("mb-2", item.color)} />
              <div className={cn("text-2xl font-black", item.color)}>{item.count}</div>
              <div className="text-[10px] text-text-muted uppercase font-bold mt-1 leading-tight">{item.label}</div>
            </div>
          );
        })}
      </div>

      {/* Fleet Summary Card */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 relative overflow-hidden">
        <div className="flex items-center gap-2 mb-4">
          <Truck size={18} className="text-text-muted" />
          <h3 className="text-sm font-medium text-text-bright">Fleet Summary</h3>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-muted">Total Fleet</span>
            <span className="text-lg font-black text-text-bright">{totalVehicles}</span>
          </div>
          <div className="h-2 w-full bg-border-subtle/50 rounded-full overflow-hidden flex">
            {inTransit > 0 && <div style={{ width: `${(inTransit / Math.max(totalVehicles, 1)) * 100}%` }} className="h-full bg-emerald-500" title="In Transit" />}
            {inactive > 0 && <div style={{ width: `${(inactive / Math.max(totalVehicles, 1)) * 100}%` }} className="h-full bg-red-500" title="Inactive / Issue" />}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-text-muted">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> In Transit: {inTransit}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> With Issue: {inactive}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
