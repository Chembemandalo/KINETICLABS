import { useState } from 'react';
import { Bell, Search, ChevronDown, CheckCircle2, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { getAvatarUrl } from '../lib/avatar';
import { useQuery, useMutation } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

interface TopbarProps {
  profileName?: string;
  profileRole?: string;
}

export function Topbar({ profileName, profileRole }: TopbarProps) {
  const authUser = getAuthUser();
  const role = authUser?.role || 'officer';
  const name = role === 'admin' ? 'Administrator' : (profileName || authUser?.name || 'User');
  const title = role === 'admin' ? 'System Manager' : (profileRole || 'Logist');

  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['currentUserProfile', authUser?.id],
    queryFn: async () => {
      if (!authUser?.id) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!authUser?.id
  });

  const { data: notifications, refetch: refetchNotifications } = useQuery({
    queryKey: ['notificationsData'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('read', false)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 10000,
    enabled: !!authUser?.id
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotifications();
    }
  });

  const clearAllNotificationsMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      refetchNotifications();
    }
  });

  return (
    <header className="px-8 py-6 flex items-center justify-between bg-transparent select-none relative">
      
      {/* Page Title */}
      <h1 className="text-[26px] font-black tracking-tight text-text-bright font-sans">
        Dashboard Overview
      </h1>

      {/* Middle Search Box */}
      <div className="flex items-center relative w-[280px]">
        <Search size={16} className="absolute left-4 text-text-muted" />
        <input
          type="text"
          placeholder="Search"
          className="w-full bg-bg-surface border border-border-subtle rounded-full pl-11 pr-4 py-2.5 text-xs text-text-bright placeholder-text-muted focus:outline-none transition-all duration-200 focus:border-text-bright/30"
        />
      </div>

      {/* Right Controls: Notifications & Profile */}
      <div className="flex items-center gap-6">
        
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
            className="p-2.5 bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle rounded-full text-text-bright hover:text-black transition-all cursor-pointer relative flex items-center justify-center"
          >
            <Bell size={16} />
            {notifications && notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#f05252] rounded-full" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotificationsDropdown && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-bg-surface border border-border-subtle rounded-2xl shadow-2xl p-4 z-50 animate-in slide-in-from-top-2 duration-150 flex flex-col max-h-96">
              <div className="flex items-center justify-between border-b border-border-subtle pb-2 mb-3">
                <span className="text-xs font-bold text-text-bright uppercase tracking-wider font-mono">Notifications</span>
                {notifications && notifications.length > 0 && (
                  <button 
                    onClick={() => clearAllNotificationsMutation.mutate()}
                    className="text-[10px] text-blue-600 hover:text-blue-500 font-bold transition-colors cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-1">
                {notifications && notifications.length > 0 ? (
                  notifications.map((n: any) => (
                    <div key={n.id} className="text-left bg-bg-base/50 border border-border-subtle p-2 rounded-xl flex items-start justify-between gap-2.5">
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-bold text-text-bright leading-snug">{n.title}</div>
                        <div className="text-[10px] text-text-muted mt-1 leading-normal break-words">{n.message}</div>
                      </div>
                      <button 
                        onClick={() => markAsReadMutation.mutate(n.id)}
                        className="text-text-muted hover:text-text-bright p-1 rounded hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
                      >
                        <CheckCircle2 size={12} className="text-emerald-500" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-6 text-center text-xs text-text-muted font-mono">No notifications</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar block */}
        <div className="flex items-center gap-3 border-l border-border-subtle pl-6">
          <img
            src={getAvatarUrl(name, profile)}
            alt={name}
            className="w-10 h-10 rounded-full border border-border-subtle object-cover bg-border-subtle"
          />
          <div className="flex flex-col text-left">
            <span className="text-xs font-bold text-text-bright tracking-tight leading-tight">{name}</span>
            <span className="text-[10px] text-text-muted capitalize leading-none mt-0.5">{title}</span>
          </div>
          <ChevronDown size={14} className="text-text-muted ml-1 cursor-pointer" />
        </div>

      </div>

    </header>
  );
}
