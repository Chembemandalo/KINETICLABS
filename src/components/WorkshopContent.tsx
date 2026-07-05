import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { Loader2, Wrench, Search, Filter, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function WorkshopContent() {
  const { data: tickets, isLoading } = useQuery({
    queryKey: ['workshopData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('workshop_logs').select('*');
      if (error) throw error;
      return data;
    }
  });

  const stats = useMemo(() => {
    if (!tickets) return { inWorkshop: 0, avgFixDays: '—', repairedMonth: 0 };
    const inWorkshop = tickets.filter((t: any) => t.status === 'In Workshop').length;
    const resolved = tickets.filter((t: any) => t.status === 'Resolved');
    const repairedMonth = resolved.length;
    let totalDays = 0;
    let countWithTime = 0;
    resolved.forEach((t: any) => {
      if (t.time_to_fix) {
        const match = t.time_to_fix.match(/([\d.]+)\s*(day|days|hour|hours)/i);
        if (match) {
          const val = parseFloat(match[1]);
          if (match[2].toLowerCase().startsWith('hour')) {
            totalDays += val / 24;
          } else {
            totalDays += val;
          }
          countWithTime++;
        }
      }
    });
    const avgDays = countWithTime > 0 ? totalDays / countWithTime : 0;
    const avgFixDays = avgDays > 0
      ? (avgDays >= 1 ? `${avgDays.toFixed(1)} Days` : `${Math.round(avgDays * 24)} Hours`)
      : '—';
    return { inWorkshop, avgFixDays, repairedMonth };
  }, [tickets]);

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
        <div className="flex items-center text-sm font-medium text-text-muted">
          <span>Kinetic Labs</span>
          <span className="mx-2">/</span>
          <span className="text-text-bright">Workshop Module</span>
        </div>
        <button className="bg-text-bright text-bg-base px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-all">
          <Wrench size={16} /> Log Breakdown
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-400">
                <AlertTriangle size={20} />
              </div>
              <div className="text-[10px] bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full font-bold uppercase">Active</div>
            </div>
            <div className="text-2xl font-bold text-text-bright mb-1">{stats.inWorkshop} Vehicles</div>
            <div className="text-sm text-text-muted">Currently in workshop</div>
          </div>
          
          <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                <Clock size={20} />
              </div>
              <div className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase">Metrics</div>
            </div>
            <div className="text-2xl font-bold text-text-bright mb-1">{stats.avgFixDays}</div>
            <div className="text-sm text-text-muted">Avg. time to fix</div>
          </div>

          <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <CheckCircle2 size={20} />
              </div>
              <div className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase">Resolved</div>
            </div>
            <div className="text-2xl font-bold text-text-bright mb-1">{stats.repairedMonth} Vehicles</div>
            <div className="text-sm text-text-muted">Repaired this month</div>
          </div>
        </div>

        <div className="flex-1 bg-bg-surface border border-border-subtle rounded-2xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-bg-sidebar/50">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-text-bright">Maintenance & Repair Logs</h4>
            <div className="flex gap-2">
              <div className="relative bg-bg-surface rounded-xl border border-border-subtle flex items-center w-[200px] overflow-hidden">
                <Search size={14} className="absolute left-3 text-text-muted" />
                <input 
                  type="text" 
                  placeholder="Search fleet number..." 
                  className="bg-transparent border-none outline-none text-xs px-8 py-2 w-full text-text-bright placeholder-text-muted" 
                />
              </div>
              <button className="bg-bg-surface flex items-center justify-center gap-2 px-3 rounded-xl border border-border-subtle text-text-muted hover:text-text-bright transition text-xs">
                <Filter size={14} />
                Filter
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-0">
            {isLoading ? (
              <div className="h-full w-full flex items-center justify-center">
                <Loader2 className="animate-spin w-8 h-8 text-text-muted" />
              </div>
            ) : (
              <table className="w-full text-xs text-left whitespace-nowrap md:whitespace-normal">
                <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle">
                  <tr>
                    <th className="p-5 font-normal">Ticket ID</th>
                    <th className="p-5 font-normal">Fleet No.</th>
                    <th className="p-5 font-normal">Problem / Issue</th>
                    <th className="p-5 font-normal">Condition</th>
                    <th className="p-5 font-normal">History</th>
                    <th className="p-5 font-normal">Date Entered</th>
                    <th className="p-5 font-normal">Time to Fix</th>
                    <th className="p-5 font-normal">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {tickets?.map((ticket: any) => (
                    <tr key={ticket.id} className="hover:bg-border-subtle/20 transition-colors">
                      <td className="p-5 font-mono text-text-bright text-[10px]">{ticket.id}</td>
                      <td className="p-5 font-bold text-text-bright font-mono">{ticket.vehicle_id}</td>
                      <td className="p-5 text-text-muted max-w-[200px] truncate" title={ticket.problem}>
                         {ticket.problem}
                      </td>
                      <td className="p-5">
                         <span className={cn(
                           "px-2 py-0.5 rounded-full text-[10px] border font-bold uppercase tracking-wider",
                           ticket.condition === 'Critical' || ticket.condition === 'Major Breakdown' 
                             ? "bg-red-500/10 text-red-500 border-red-500/20" 
                             : "bg-orange-500/10 text-orange-400 border-orange-500/20"
                         )}>
                           {ticket.condition}
                         </span>
                      </td>
                      <td className="p-5 text-center">
                         <div className="flex items-center gap-2">
                           <span className="font-bold text-text-bright">{ticket.breakdown_count}</span>
                           <span className="text-[10px] text-text-muted">breakdowns</span>
                         </div>
                      </td>
                      <td className="p-5 text-text-muted">{ticket.date_entered}</td>
                      <td className="p-5 font-mono">
                         {ticket.time_to_fix ? (
                           <span className="text-emerald-400">{ticket.time_to_fix}</span>
                         ) : (
                           <span className="text-text-muted italic">—</span>
                         )}
                      </td>
                      <td className="p-5">
                         {ticket.status === 'Resolved' ? (
                            <span className="flex items-center gap-1.5 text-emerald-500 text-xs font-bold">
                               <CheckCircle2 size={14} /> Resolved
                            </span>
                         ) : (
                            <span className="flex items-center gap-1.5 text-blue-400 text-xs font-bold">
                               <Clock size={14} /> In Workshop
                            </span>
                         )}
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
