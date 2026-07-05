import { MoreHorizontal } from 'lucide-react';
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

export function OrdersWidget({ orders, total }: { orders: any[], total: number }) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-2xl h-full flex flex-col">
      <div className="p-5 border-b border-border-subtle flex items-start justify-between">
        <div>
          <h3 className="text-sm font-medium mb-1">Orders</h3>
          <div className="text-xs text-text-muted">Total:{total}</div>
        </div>
        
        <div className="flex items-center gap-2">
          <select className="bg-bg-surface border border-border-subtle text-xs px-3 py-1.5 rounded-lg outline-none text-text-muted hover:text-text-bright transition cursor-pointer">
            <option>Month</option>
          </select>
          <button className="bg-bg-surface border border-border-subtle p-1.5 rounded-lg text-text-muted hover:text-text-bright transition">
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {orders.map((order, idx) => (
          <div key={idx} className="p-4 rounded-xl hover:bg-border-subtle/30 transition-colors border border-transparent hover:border-border-subtle relative">
            <div className="flex items-center gap-4 mb-4">
              <span className="font-semibold text-sm">{order.id}</span> 
              <span className={cn(
                "px-2 py-0.5 rounded text-[10px] font-medium border",
                statusColors[order.status]
              )}>
                {order.status}
              </span>
            </div>

            <div className="flex gap-8">
              {/* Timeline */}
              <div className="flex-1 relative">
                <div className="text-xs text-text-muted mb-3">Shipment Route</div>
                
                <div className="relative pl-6 space-y-4">
                  {/* Vertical Line */}
                  <div className="absolute left-1.5 top-2 bottom-4 w-px bg-border-subtle/50 border-l border-dashed border-border-subtle" />
                  
                  {/* Origin */}
                  <div className="relative text-xs text-text-muted leading-tight">
                    <div className="absolute -left-[23px] top-1 w-2.5 h-2.5 bg-text-muted rounded-full border border-bg-surface" />
                    <span className="text-text-bright block mb-0.5">{order.route[0].split(',')[0]}</span>
                    {order.route[0].split(',').slice(1).join(',')}
                  </div>
                  
                  {/* Destination */}
                  <div className="relative text-xs text-text-muted leading-tight">
                    <div className="absolute -left-[23px] top-1 w-2.5 h-2.5 bg-bg-surface border-[2px] border-text-muted rounded-full" />
                    <span className="text-text-bright block mb-0.5">{order.route[1].split(',')[0]}</span>
                    {order.route[1].split(',').slice(1).join(',')}
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="w-32 flex flex-col gap-4">
                <div>
                  <div className="text-xs text-text-muted mb-1">Est. delivery</div>
                  <div className="text-xs font-semibold text-text-bright">{order.estDelivery}</div>
                </div>
                {order.driver && (
                  <div>
                    <div className="text-xs text-text-muted mb-1">Assigned Driver</div>
                    <div className="text-xs font-semibold text-text-bright">{order.driver}</div>
                  </div>
                )}
                <div>
                  <div className="text-xs text-text-muted mb-1">Total weight</div>
                  <div className="text-xs font-semibold text-text-bright">{order.totalWeight}</div>
                </div>
              </div>
            </div>
            
            {idx !== orders.length - 1 && (
              <div className="absolute bottom-0 left-4 right-4 h-px bg-border-subtle" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
