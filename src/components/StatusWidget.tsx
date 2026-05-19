import { Truck } from 'lucide-react';

interface StatusWidgetProps {
  delivered: number;
  inTransit: number;
  delayed: number;
  cancelled: number;
  vehiclesInTransitCount: number;
}

export function StatusWidget({ delivered, inTransit, delayed, cancelled, vehiclesInTransitCount }: StatusWidgetProps) {
  const total = delivered + inTransit + delayed + cancelled;
  
  const widthPcents = {
    delivered: (delivered / total) * 100,
    inTransit: (inTransit / total) * 100,
    delayed: (delayed / total) * 100,
    cancelled: (cancelled / total) * 100,
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Status Overview Card */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium">Status Overview</h3>
          <select className="bg-bg-surface border border-border-subtle text-xs px-2 py-1 rounded-lg outline-none text-text-muted hover:text-text-bright transition cursor-pointer">
            <option>Month</option>
          </select>
        </div>

        <div className="space-y-4">
          {/* Stacked Bar */}
          <div className="h-3.5 w-full bg-border-subtle/50 rounded-full overflow-hidden flex">
            <div style={{ width: `${widthPcents.delivered}%` }} className="h-full bg-status-delivered border-r border-bg-surface" />
            <div style={{ width: `${widthPcents.inTransit}%` }} className="h-full bg-status-intransit border-r border-bg-surface" />
            <div style={{ width: `${widthPcents.delayed}%` }} className="h-full bg-status-loading border-r border-bg-surface" />
            <div style={{ width: `${widthPcents.cancelled}%` }} className="h-full bg-status-cancelled" />
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-y-2 text-[10px] font-medium text-text-muted">
            <div className="flex items-center gap-1.5 ">
              <div className="w-2.5 h-2.5 rounded shadow-sm bg-status-delivered" /> Delivered
            </div>
            <div className="flex items-center gap-1.5 ">
              <div className="w-2.5 h-2.5 rounded shadow-sm bg-status-intransit" /> In Transit
            </div>
            <div className="flex items-center gap-1.5 ">
              <div className="w-2.5 h-2.5 rounded shadow-sm bg-status-loading" /> Delayed
            </div>
            <div className="flex items-center gap-1.5 ">
              <div className="w-2.5 h-2.5 rounded shadow-sm bg-status-cancelled" /> Cancelled
            </div>
          </div>
        </div>
      </div>

      {/* Vehicles in Transit Card */}
      <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
        <h3 className="text-sm font-medium text-text-muted">Vehicles in Transit</h3>
        
        <div className="mt-4 flex items-end justify-between">
          <div>
            <div className="text-status-delivered text-sm font-semibold mb-[-4px]">+5</div>
            <div className="text-5xl font-light text-text-bright">{vehiclesInTransitCount}</div>
          </div>
        </div>

        {/* Truck abstract representation relative to card */}
        <div className="absolute -bottom-4 -right-4 opacity-50 text-text-muted">
           <Truck size={100} strokeWidth={1} className="opacity-20" />
        </div>
      </div>
    </div>
  );
}
