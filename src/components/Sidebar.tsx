import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Truck,
  ClipboardList,
  Users,
  Map,
  Wrench,
  FileText,
  Shield,
  HelpCircle,
  Settings,
  LogOut,
  Sun,
  Moon,
  Loader2
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getAuthUser, signOut } from '../lib/auth';
import { useQuery } from '@tanstack/react-query';
import { setCookie } from '../lib/cookies';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', id: 'dashboard' },
  { icon: Truck, label: 'Vehicles', path: '/vehicles', id: 'vehicles' },
  { icon: ClipboardList, label: 'Nomination', path: '/nomination', id: 'nomination' },
  { icon: Users, label: 'Truckers', path: '/truckers', id: 'truckers' },
  { icon: Users, label: 'Drivers', path: '/drivers', id: 'drivers' },
  { icon: Map, label: 'Tracking', path: '/tracking', id: 'tracking' },
  { icon: Wrench, label: 'Workshop', path: '/workshop', id: 'workshop' },
  { icon: FileText, label: 'Reports', path: '/reports', id: 'reports' },
  { icon: Shield, label: 'Admin', path: '/admin', id: 'admin' },
];

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const authUser = getAuthUser();
  const role = authUser?.role || 'officer';

  const [isDark, setIsDark] = useState(false);
  const [allowedModules, setAllowedModules] = useState<string[]>([]);

  useEffect(() => {
    // Detect initial theme on load
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    setIsDark(isCurrentlyDark);

    // Watch for theme class changes universally to sync sidebar toggle
    const observer = new MutationObserver(() => {
      const isNowDark = document.documentElement.classList.contains('dark');
      setIsDark(isNowDark);
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Sync initial theme from database on mount if session is active
  useEffect(() => {
    if (!authUser?.id && !authUser?.email) return;
    let isMounted = true;
    (async () => {
      try {
        const profileId = await resolveProfileId();
        if (profileId && isMounted) {
          const { data: settings } = await supabase
            .from('user_settings')
            .select('theme')
            .eq('profile_id', profileId)
            .maybeSingle();
          if (settings?.theme && isMounted) {
            const dbTheme = settings.theme;
            if (dbTheme === 'dark') {
              document.documentElement.classList.add('dark');
              document.documentElement.classList.remove('light');
            } else {
              document.documentElement.classList.add('light');
              document.documentElement.classList.remove('dark');
            }
            setCookie('theme', dbTheme);
          }
        }
      } catch (err) {
        console.error('Failed to sync initial theme from Supabase', err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [authUser?.id, authUser?.email]);

  const resolveProfileId = async (): Promise<string | null> => {
    if (authUser?.email) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('contact_email', authUser.email)
        .maybeSingle();
      if (profile?.id) return profile.id;
    }
    if (authUser?.id) return authUser.id;
    return null;
  };

  const toggleTheme = async () => {
    const newTheme = isDark ? 'light' : 'dark';
    
    // Toggle DOM classes
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    
    // Persist to cookie
    setCookie('theme', newTheme);
    
    // Persist to database
    try {
      const profileId = await resolveProfileId();
      if (profileId) {
        await supabase
          .from('user_settings')
          .upsert({ 
            profile_id: profileId, 
            theme: newTheme, 
            updated_at: new Date().toISOString() 
          }, { onConflict: 'profile_id' });
      }
    } catch (err) {
      console.error('Failed to sync theme to Supabase', err);
    }
  };

  const handleLogout = () => {
    signOut();
    navigate('/login');
  };

  const { data: dbStatus } = useQuery({
    queryKey: ['dbConnection'],
    queryFn: async () => {
      try {
        const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
        if (error) {
          const { error: vErr } = await supabase.from('vehicles').select('count', { count: 'exact', head: true });
          if (vErr) throw vErr;
        }
        return { connected: true };
      } catch {
        return { connected: false };
      }
    },
    refetchInterval: 30000
  });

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

  useEffect(() => {
    async function loadPermissions() {
      try {
        const mappedRole = role.toUpperCase();
        const { data, error } = await supabase.from('module_permissions').select('*');
        if (error) throw error;
        const rolePerm = data?.find(p => p.role === mappedRole);
        const perms = rolePerm?.modules || [];
        setAllowedModules(perms);
      } catch {
        setAllowedModules([]);
      }
    }
    loadPermissions();
  }, [role]);

  // Filter visibility based on role permissions and department checks
  const visibleNavItems = navItems.filter(item => {
    if (item.id === 'nomination') {
      return role === 'admin' || 
             profile?.system_role === 'ADMIN' || 
             profile?.department === 'Operations' || 
             profile?.department === 'Dispatch';
    }
    if (role === 'admin') return true;
    return allowedModules.includes(item.id);
  });

  const accountItems = [
    { icon: HelpCircle, label: 'Help', path: '#' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  return (
    <aside className="w-[260px] bg-bg-sidebar flex flex-col border-r border-border-subtle h-full justify-between select-none">
      
      {/* Top Section */}
      <div className="flex flex-col pt-8 px-6 overflow-y-auto">
        
        {/* Kinetic Labs Logo Header */}
        <div className="flex items-center gap-3 mb-8 pl-1">
          <svg width="26" height="18" viewBox="0 0 28 18" fill="none" className="text-text-bright">
            {/* 3 Speed Lines */}
            <path d="M1 4h5M0 9h6M1 14h4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            {/* Truck Shape */}
            <path d="M8 3h11a1 1 0 0 1 1 1v9h2v-3l3-1 2 2v2.5H28v1H24a2 2 0 0 1-4 0H12a2 2 0 0 1-4 0H8V3z" fill="currentColor" />
            <circle cx="10" cy="14" r="1.5" fill="currentColor" />
            <circle cx="22" cy="14" r="1.5" fill="currentColor" />
          </svg>
          <span className="font-extrabold text-2xl tracking-tight text-text-bright font-sans">Kinetic Labs</span>
        </div>

        {/* Navigation Categories */}
        <div className="space-y-6">
          
          {/* MENU Group (restored dynamic list) */}
          <div>
            <div className="text-[10px] font-bold text-text-muted/70 tracking-widest uppercase mb-3 pl-3">
              Menu
            </div>
            <nav className="space-y-1">
              {visibleNavItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <NavLink
                    key={item.label}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all duration-200",
                      isActive
                        ? "bg-[#1C1917] text-white font-bold shadow-md"
                        : "text-text-muted hover:text-text-bright hover:bg-white/10"
                    )}
                  >
                    <item.icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* ACCOUNT Group */}
          <div>
            <div className="text-[10px] font-bold text-text-muted/70 tracking-widest uppercase mb-3 pl-3">
              Account
            </div>
            <nav className="space-y-1">
              {accountItems.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.path}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all duration-200",
                    isActive
                      ? "bg-[#1C1917] text-white font-bold"
                      : "text-text-muted hover:text-text-bright hover:bg-white/10"
                  )}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              ))}

              {/* Log out Button */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold text-text-muted hover:text-text-bright hover:bg-white/10 transition-all duration-200 text-left cursor-pointer"
              >
                <LogOut size={16} />
                <span>Log out</span>
              </button>
            </nav>
          </div>

        </div>

      </div>

      {/* Bottom Section */}
      <div className="p-6 space-y-4 border-t border-border-subtle/50">
        
        {/* Sliding Sun/Moon Toggle Theme Indicator */}
        <div 
          onClick={toggleTheme}
          className="w-20 h-9 bg-[#E5E0D8]/60 hover:bg-[#E5E0D8]/80 border border-[#E5E0D8] rounded-full p-1 flex items-center cursor-pointer relative transition-all duration-200"
        >
          {/* Slider background thumb */}
          <div 
            className={cn(
              "absolute top-0.5 bottom-0.5 w-7.5 h-7.5 rounded-full bg-[#1C1917] shadow-lg transition-transform duration-300 flex items-center justify-center text-white",
              isDark ? "translate-x-10" : "translate-x-0"
            )}
          >
            {isDark ? <Moon size={13} fill="currentColor" /> : <Sun size={13} fill="currentColor" />}
          </div>
          
          {/* Static Icons beneath */}
          <div className="w-full flex justify-between px-2 text-[#78716C] pointer-events-none">
            <Sun size={13} className={cn(!isDark && "opacity-0")} />
            <Moon size={13} className={cn(isDark && "opacity-0")} />
          </div>
        </div>

        {/* Database Connectivity Indicator */}
        <div className="flex items-center gap-2 text-[10px] font-mono text-text-muted/80 pl-1">
          {dbStatus === undefined ? (
            <Loader2 size={10} className="animate-spin" />
          ) : dbStatus?.connected ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>DB Connected</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              <span>DB Disconnected</span>
            </>
          )}
        </div>

      </div>

    </aside>
  );
}
