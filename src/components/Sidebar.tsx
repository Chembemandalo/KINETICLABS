import {
  LayoutDashboard,
  Box,
  Truck,
  FileText,
  Wallet,
  BarChart2,
  Settings,
  LogOut,
  Bell,
  PanelLeftClose,
  Play,
  Map,
  Shield,
  Wrench,
  Users
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { NavLink, useNavigate } from 'react-router-dom';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: Box, label: 'Orders', path: '/orders' },
  { icon: Truck, label: 'Vehicles', path: '/vehicles' },
  { icon: Users, label: 'Drivers', path: '/truckers' },
  { icon: Map, label: 'Tracking', path: '/tracking' },
  { icon: Wrench, label: 'Workshop', path: '/workshop' },
  { icon: FileText, label: 'Reports', path: '/reports' },
  { icon: Shield, label: 'Admin', path: '/admin', adminOnly: true },
  { icon: Wallet, label: 'Finance', path: '/finance' },
  { icon: BarChart2, label: 'Analytics', path: '/analytics' },
];

export function Sidebar() {
  const navigate = useNavigate();
  const role = localStorage.getItem('user_role') || 'officer';
  const name = role === 'admin' ? 'Administrator' : 'Daniel Chembe';
  const title = role === 'admin' ? 'System Manager' : 'Trucking Officer';

  const handleLogout = () => {
    localStorage.removeItem('user_role');
    navigate('/login');
  };

  return (
    <aside className="w-[280px] bg-bg-sidebar flex flex-col border-r border-border-subtle h-full overflow-y-auto">
      {/* Header */}
      <div className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Logo icon representation */}
          <div className="w-6 h-6 rounded-md bg-text-bright text-bg-sidebar flex items-center justify-center font-bold text-sm">
            K
          </div>
          <span className="font-semibold text-lg tracking-wide">Kinetic Labs</span>
        </div>
        <button className="text-text-muted hover:text-text-bright transition-colors">
          <PanelLeftClose size={20} />
        </button>
      </div>

      {/* User Profile */}
      <div className="px-6 pb-6">
        <div className="flex items-center justify-between bg-bg-surface rounded-2xl p-3 border border-border-subtle">
          <div className="flex items-center gap-3">
            <img 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`} 
              alt={name} 
              className="w-10 h-10 rounded-full bg-border-subtle"
            />
            <div>
              <div className="text-sm font-medium text-text-bright">{name}</div>
              <div className="text-xs text-text-muted">{title}</div>
            </div>
          </div>
          <button className="text-text-muted hover:text-text-bright relative">
            <Bell size={18} />
            <span className="absolute top-0 right-0 w-2 h-2 bg-status-cancelled rounded-full border border-bg-surface"></span>
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.filter(item => !item.adminOnly || role === 'admin').map((item) => (
          <NavLink
            key={item.label}
            to={item.path}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              isActive 
                ? "bg-border-subtle/50 text-text-bright" 
                : "text-text-muted hover:text-text-bright hover:bg-border-subtle/30"
            )}
          >
            <item.icon size={20} />
            {item.label}
          </NavLink>
        ))}

        <div className="pt-8">
          <NavLink
            to="/settings"
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              isActive 
                ? "bg-border-subtle/50 text-text-bright font-bold" 
                : "text-text-muted hover:text-text-bright hover:bg-border-subtle/30"
            )}
          >
            <Settings size={20} />
            Settings
          </NavLink>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-text-muted hover:text-text-bright hover:bg-border-subtle/30 transition-all text-left"
          >
            <LogOut size={20} />
            Log out
          </button>
        </div>
      </nav>

      {/* Bottom Card */}
      <div className="p-6">
        <div className="bg-bg-surface rounded-2xl p-5 border border-border-subtle relative overflow-hidden">
          {/* Box graphic illusion */}
          <div className="absolute -right-4 -top-4 opacity-20 pointer-events-none text-text-muted">
            <Box size={100} strokeWidth={1} />
          </div>
          
          <h3 className="font-semibold mb-1 text-text-bright">Kinetic Labs App</h3>
          <p className="text-xs text-text-muted mb-4 max-w-[140px] leading-relaxed">
            Manage deliveries and deliver anywhere
          </p>
          <button className="w-full bg-text-bright text-bg-base font-semibold rounded-lg py-2.5 text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
            <Play size={16} fill="currentColor" />
            Download app
          </button>
        </div>
      </div>
    </aside>
  );
}
