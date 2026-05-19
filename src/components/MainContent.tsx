import { useQuery } from '@tanstack/react-query';
import { Topbar } from './Topbar';
import { MapWidget } from './MapWidget';
import { VolumeChartWidget } from './VolumeChartWidget';
import { StatusWidget } from './StatusWidget';
import { OrdersWidget } from './OrdersWidget';
import { Loader2 } from 'lucide-react';

export function MainContent() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboardData'],
    queryFn: async () => {
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to fetch dashboard data');
      return res.json();
    }
  });

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <Topbar />

      <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
        {isLoading || !data ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="animate-spin w-8 h-8 text-text-muted" />
          </div>
        ) : (
          <>
            {/* Top Area - Map */}
            <MapWidget data={data} />

            {/* Bottom Area - 3 Column Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 auto-rows-min">
              <div className="xl:col-span-1 space-y-6">
                 <VolumeChartWidget data={data.shipmentsVolumeData} />
                 <StatusWidget 
                   delivered={data.deliveredToday} 
                   inTransit={data.inTransitToday} 
                   delayed={78} // Estimated
                   cancelled={20} // Estimated
                   vehiclesInTransitCount={data.vehiclesInTransitCount} 
                 />
              </div>

              <div className="xl:col-span-2 relative h-full min-h-[300px]">
                 <OrdersWidget orders={data.orders} total={data.ordersTotal} />
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
