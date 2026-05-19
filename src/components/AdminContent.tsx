import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Users, Shield, Settings, UserPlus, Trash2, Key } from 'lucide-react';

export function AdminContent() {
  const { data: personnel, isLoading } = useQuery({
    queryKey: ['personnelData'],
    queryFn: async () => {
      const res = await fetch('/api/personnel');
      if (!res.ok) throw new Error('Failed to fetch personnel');
      return res.json();
    }
  });

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative">
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
        <div className="flex items-center text-sm font-medium text-text-muted">
          <span>Kinetic Labs</span>
          <span className="mx-2">/</span>
          <span className="text-text-bright">Administration Console</span>
        </div>
        <button className="bg-text-bright text-bg-base px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-all">
          <UserPlus size={16} /> Provision New User
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-8 space-y-8">
        {/* RBAC Overview Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                 <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Shield size={20} />
                 </div>
                 <div className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase">System</div>
              </div>
              <div className="text-2xl font-bold text-text-bright mb-1">Active Roles</div>
              <div className="text-sm text-text-muted">7 Departments Defined</div>
           </div>
           <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                 <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                    <Users size={20} />
                 </div>
                 <div className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-bold uppercase">Workforce</div>
              </div>
              <div className="text-2xl font-bold text-text-bright mb-1">Authenticated</div>
              <div className="text-sm text-text-muted">12 Active Sessions</div>
           </div>
           <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                 <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                    <Key size={20} />
                 </div>
                 <div className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full font-bold uppercase">Security</div>
              </div>
              <div className="text-2xl font-bold text-text-bright mb-1">Audit Logs</div>
              <div className="text-sm text-text-muted">244 Events Recorded</div>
           </div>
           <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                 <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                    <Settings size={20} />
                 </div>
                 <div className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full font-bold uppercase">Ops</div>
              </div>
              <div className="text-2xl font-bold text-text-bright mb-1">API Health</div>
              <div className="text-sm text-text-muted">99.9% Uptime</div>
           </div>
        </div>

        {/* User Management Table */}
        <div className="bg-bg-surface border border-border-subtle rounded-3xl overflow-hidden shadow-2xl">
           <div className="p-6 border-b border-border-subtle flex justify-between items-center">
              <div>
                 <h2 className="text-lg font-bold text-text-bright">Management & Operations Staff</h2>
                 <p className="text-xs text-text-muted">Manage departmental access and role assignments</p>
              </div>
           </div>
           
           <div className="p-0">
              {isLoading ? (
                <div className="p-12 flex justify-center"><Loader2 className="animate-spin" /></div>
              ) : (
                <table className="w-full text-xs text-left">
                   <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle">
                      <tr>
                         <th className="p-5 font-normal">Full Name</th>
                         <th className="p-5 font-normal">Department</th>
                         <th className="p-5 font-normal">System Role</th>
                         <th className="p-5 font-normal">Status</th>
                         <th className="p-5 font-normal text-right">Actions</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-border-subtle">
                      {/* Mapping Management */}
                      {Object.entries(personnel.management).map(([key, name]: [string, any]) => (
                        <tr key={key} className="hover:bg-border-subtle/20 transition-colors">
                           <td className="p-5 font-bold text-text-bright">{name}</td>
                           <td className="p-5 uppercase text-[10px] font-mono">{key.replace(/([A-Z])/g, ' $1').trim()}</td>
                           <td className="p-5 text-blue-400 font-bold">MANAGEMENT</td>
                           <td className="p-5">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] border border-emerald-500/20 uppercase font-black tracking-tighter">Active</span>
                           </td>
                           <td className="p-5 text-right">
                              <div className="flex justify-end gap-2">
                                 <button className="p-2 hover:text-text-bright text-text-muted transition-colors"><Shield size={14} /></button>
                                 <button className="p-2 hover:text-red-400 text-text-muted transition-colors"><Trash2 size={14} /></button>
                              </div>
                           </td>
                        </tr>
                      ))}
                      {/* Mapping Specific Staff */}
                      {[{ list: personnel.truckers, dept: 'Trucking' }, { list: personnel.operations, dept: 'Operations' }, { list: personnel.dispatch, dept: 'Dispatch' }].map(dept => (
                        dept.list.map((name: string) => (
                           <tr key={name} className="hover:bg-border-subtle/20 transition-colors">
                              <td className="p-5 font-bold text-text-bright">{name}</td>
                              <td className="p-5 uppercase text-[10px] font-mono">{dept.dept}</td>
                              <td className="p-5 text-emerald-400 font-bold">OFFICER</td>
                              <td className="p-5">
                                 <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] border border-emerald-500/20 uppercase font-black tracking-tighter">Active</span>
                              </td>
                              <td className="p-5 text-right">
                                 <div className="flex justify-end gap-2">
                                    <button className="p-2 hover:text-text-bright text-text-muted transition-colors"><Shield size={14} /></button>
                                    <button className="p-2 hover:text-red-400 text-text-muted transition-colors"><Trash2 size={14} /></button>
                                 </div>
                              </td>
                           </tr>
                        ))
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
