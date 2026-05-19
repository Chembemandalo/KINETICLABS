import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis
} from 'recharts';

export function VolumeChartWidget({ data }: { data: any }) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-2xl p-5 w-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-medium">Shipments Volume & Transit Time</h3>
        <select className="bg-bg-surface border border-border-subtle text-xs px-3 py-1.5 rounded-lg outline-none text-text-muted hover:text-text-bright transition cursor-pointer">
          <option>Month</option>
          <option>Week</option>
          <option>Year</option>
        </select>
      </div>

      <div className="h-[180px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorShipments" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="month" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#71717a', fontSize: 10 }}
              dy={10}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-bg-sidebar border border-border-subtle rounded-xl p-3 shadow-xl backdrop-blur-md">
                      <div className="text-[10px] text-text-muted font-mono mb-2">05.06.2026</div> {/* Hardcoded date for mockup */}
                      <div className="flex items-center gap-2 text-xs mb-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-status-delivered" />
                        <span className="text-text-muted">Shipments</span>
                        <span className="font-semibold text-text-bright ml-auto">{data.shipments}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-text-muted" />
                        <span className="text-text-muted">Avg. Time</span>
                        <span className="font-semibold text-text-bright ml-auto">{data.avgTime}h 53m</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area 
              type="monotone" 
              dataKey="shipments" 
              stroke="#10b981" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorShipments)" 
            />
            <Area 
              type="monotone" 
              dataKey="avgTime" 
              stroke="#71717a" 
              strokeWidth={1}
              fill="transparent" 
              // A trick to make the line render roughly in middle
              style={{ transform: 'translateY(-20px)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
