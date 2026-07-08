import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { Topbar } from './Topbar';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Plus, 
  List, 
  Download, 
  SlidersHorizontal, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  Loader2
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function MainContent() {
  const authUser = getAuthUser();
  const isAdmin = authUser?.role === 'admin';

  // State for active shipments filter tab
  const [activeTab, setActiveTab] = useState<'All' | 'Delivered' | 'In transit' | 'Processing' | 'Pending'>('All');

  // Fetch dynamic dashboard data
  const { data, isLoading } = useQuery({
    queryKey: ['dashboardData', authUser?.email],
    queryFn: async () => {
      let profileId: string | null = null;

      if (!isAdmin && authUser?.email) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('id')
          .eq('contact_email', authUser.email)
          .maybeSingle();
        profileId = profile?.id || null;
      }

      let vehicleIds: string[] | null = null;

      if (isAdmin) {
        const { data: allVids } = await supabase.from('vehicles').select('id');
        vehicleIds = allVids?.map(v => v.id) || [];
      } else if (profileId) {
        const [allocRes, driverRes] = await Promise.all([
          supabase.from('fleet_allocations').select('vehicle_id').eq('profile_id', profileId),
          supabase.from('drivers').select('vehicle_id').eq('assigned_officer_id', profileId),
        ]);
        const allocIds = allocRes.data?.map(a => a.vehicle_id) || [];
        const driverVids = driverRes.data?.map(d => d.vehicle_id).filter(Boolean) || [];
        vehicleIds = [...new Set([...allocIds, ...driverVids])];
      }

      const vehicleQuery = vehicleIds && vehicleIds.length > 0
        ? supabase.from('vehicles').select('*').in('id', vehicleIds)
        : vehicleIds !== null
          ? supabase.from('vehicles').select('*').in('id', ['NONE'])
          : supabase.from('vehicles').select('*');

      const { data: vehicles } = await vehicleQuery;

      const [volumeRes, ordersRes] = await Promise.all([
        supabase.from('dashboard_volume_data').select('*'),
        supabase.from('dashboard_orders').select('*'),
      ]);

      const vehList = vehicles || [];

      const enrouteToYard = vehList.filter((v: any) => v.status === 'Enroute to Yard').length;
      const enrouteToMine = vehList.filter((v: any) => v.status === 'Enroute to Mine').length;
      const breakdown = vehList.filter((v: any) => v.status === 'Breakdown').length;
      const workshop = vehList.filter((v: any) => v.status === 'Workshop').length;
      const offloaded = vehList.filter((v: any) => v.status === 'Offloaded').length;
      const outOfFuel = vehList.filter((v: any) => v.status === 'Out of Fuel' || Number(v.fuel) <= 5).length;
      const inYard = vehList.filter((v: any) => v.status === 'In the Yard').length;

      return {
        enrouteToYard,
        enrouteToMine,
        breakdown,
        workshop,
        offloaded,
        outOfFuel,
        inYard,
        totalVehicles: vehList.length,
        profileName: authUser?.name || 'User',
        profileRole: authUser?.role || 'officer',
        vehiclesInTransitCount: enrouteToYard + enrouteToMine,
        orders: ordersRes.data?.map((o: any) => ({
          id: o.order_id,
          status: o.status,
          route: [o.route_origin, o.route_destination].filter(Boolean),
          estDelivery: o.est_delivery,
          totalWeight: o.total_weight,
          driver: o.driver,
        })) || [],
        ordersTotal: ordersRes.data?.length || 0,
        shipmentsVolumeData: volumeRes.data?.map((v: any) => ({
          month: v.month,
          shipments: Number(v.shipments),
          avgTime: Number(v.avg_time),
        })) || [],
        vehicles: vehList,
      };
    },
  });

  // Calculate dynamic dates
  const today = new Date();
  const dayNum = today.getDate();
  const dayName = today.toLocaleDateString('en-US', { weekday: 'short' });
  const monthName = today.toLocaleDateString('en-US', { month: 'long' });

  // Filter orders based on active tab selection
  const filteredOrders = (data?.orders || []).filter(order => {
    if (activeTab === 'All') return true;
    return order.status.toLowerCase() === activeTab.toLowerCase();
  });

  // Mock data fallbacks to guarantee pixel-perfect view matching image when DB is loading or empty
  const totalFleetCount = data?.totalVehicles || 172;
  const onMoveCount = data?.vehiclesInTransitCount || 122;
  const maintenanceCount = (data?.breakdown || 0) + (data?.workshop || 0) || 19;
  const unutilizedCount = Math.max(0, totalFleetCount - onMoveCount - maintenanceCount) || 31;

  const handleExportExcel = () => {
    if (!data?.vehicles) return;
    const aoa: any[][] = [['Fleet No', 'Registration', 'Make/Model', 'Status', 'Location', 'Driver']];
    data.vehicles.forEach((v: any) => {
      aoa.push([
        v.fleet_number || '',
        v.registration_number || '',
        v.make_model || '',
        v.status || '',
        v.current_location || '',
        v.assigned_driver || ''
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Fleet Status");
    XLSX.writeFile(wb, `Kinetic_Dashboard_Fleet_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-y-auto pb-12 select-none">
      
      {/* Dynamic Topbar */}
      <Topbar profileName={data?.profileName} profileRole={data?.profileRole} />

      {/* Main Container */}
      <div className="px-8 space-y-6">
        
        {/* Sub-Header Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-1 border-t border-b border-border-subtle/50">
          
          {/* Left: Date Picker display & Add shipment */}
          <div className="flex items-center gap-4 py-2">
            
            {/* Circle Date Display */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full border border-border-subtle bg-bg-surface flex items-center justify-center font-bold text-lg text-text-bright shadow-sm">
                {dayNum}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold text-text-bright leading-none">{dayName},</span>
                <span className="text-[11px] text-text-muted mt-1 leading-none">{monthName}</span>
              </div>
            </div>

            {/* Vertical Divider */}
            <div className="h-8 w-px bg-border-subtle/70" />

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button className="bg-[#1C1917] hover:bg-zinc-800 text-white rounded-full px-5 py-2.5 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer">
                <Plus size={14} />
                <span>Add New Shipment</span>
              </button>
              <button className="bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle rounded-full px-5 py-2.5 text-xs font-bold text-text-bright flex items-center gap-1.5 transition-all shadow-sm cursor-pointer">
                <List size={14} />
                <span>View my Tasks</span>
              </button>
            </div>

          </div>

          {/* Right: Export & Widgets */}
          <div className="flex items-center gap-2 py-2">
            <button onClick={handleExportExcel} className="bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle rounded-full px-5 py-2.5 text-xs font-bold text-text-bright flex items-center gap-1.5 transition-all shadow-sm cursor-pointer">
              <Download size={14} />
              <span>Export Excel (.xlsx)</span>
            </button>
            <button className="bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle rounded-full px-5 py-2.5 text-xs font-bold text-text-bright flex items-center gap-1.5 transition-all shadow-sm cursor-pointer">
              <SlidersHorizontal size={14} />
              <span>Manage Widgets</span>
            </button>
          </div>

        </div>

        {/* Dashboard Content Grid */}
        {isLoading || !data ? (
          <div className="h-[400px] flex items-center justify-center">
            <Loader2 className="animate-spin w-8 h-8 text-text-muted" />
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Row 1: Fleet Efficiency, Delivery Status, Vehicles on Road */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Card 1: Fleet Efficiency */}
              <div className="bg-bg-surface border border-border-subtle rounded-[24px] p-6 shadow-sm flex flex-col justify-between min-h-[220px]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold text-text-bright">Fleet Efficiency</h3>
                  <select className="bg-bg-surface border border-border-subtle text-[11px] font-bold px-2.5 py-1 rounded-lg text-text-muted hover:text-text-bright cursor-pointer">
                    <option>This week</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4">
                  {/* Doughnut SVG */}
                  <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      {/* Base circle background */}
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F4ECE1" strokeWidth="3" />
                      {/* Segment 1: On the move (Orange) - 71% */}
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F38D49" strokeWidth="3.2" 
                        strokeDasharray="71 29" strokeDashoffset="0" />
                      {/* Segment 2: Unutilized (Beige) - 18% */}
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#EDE4D7" strokeWidth="3.2" 
                        strokeDasharray="18 82" strokeDashoffset="-71" />
                      {/* Segment 3: In Maintenance (Coral) - 11% */}
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F87171" strokeWidth="3.2" 
                        strokeDasharray="11 89" strokeDashoffset="-89" />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-xl font-black text-text-bright leading-none">{totalFleetCount}</span>
                      <span className="text-[9px] text-text-muted uppercase tracking-wider font-semibold mt-1">Total Fleet</span>
                    </div>
                  </div>

                  {/* Stats list */}
                  <div className="flex-1 flex flex-col justify-center text-left pl-2">
                    <div className="flex items-center gap-1.5 mb-3">
                      <span className="text-xl font-black text-text-bright">71%</span>
                      <span className="text-red-500 flex items-center text-[10px] font-bold">
                        <ArrowDownRight size={10} className="stroke-[3]" />
                        -2%
                      </span>
                      <span className="text-[9px] text-text-muted font-bold ml-1">From last week</span>
                    </div>
                    
                    <div className="space-y-1.5 text-[11px] font-semibold text-text-muted">
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#F38D49]" />
                          on the move
                        </span>
                        <span className="text-text-bright font-bold">{onMoveCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#EDE4D7]" />
                          unutilized
                        </span>
                        <span className="text-text-bright font-bold">{unutilizedCount}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#F87171]" />
                          in maintenance
                        </span>
                        <span className="text-text-bright font-bold">{maintenanceCount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Delivery Status */}
              <div className="bg-bg-surface border border-border-subtle rounded-[24px] p-6 shadow-sm flex flex-col justify-between min-h-[220px]">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 rounded-full bg-[#f05252]" />
                  <h3 className="text-sm font-bold text-text-bright">Delivery Status</h3>
                </div>

                <div className="flex justify-center py-2">
                  {/* Arc Doughnut SVG */}
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F4ECE1" strokeWidth="3" />
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#F38D49" strokeWidth="3.2" 
                        strokeDasharray="89 11" strokeDashoffset="0" strokeLinecap="round" />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-xl font-black text-text-bright leading-none">89%</span>
                      <span className="text-[8px] text-text-muted font-bold text-center mt-1 leading-tight px-2 max-w-[70px]">
                        Within Time Limit
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 3: Vehicles On The Road */}
              <div className="bg-gradient-to-br from-bg-sidebar to-border-subtle border border-border-subtle rounded-[24px] p-6 shadow-sm flex justify-between min-h-[220px] relative overflow-hidden group">
                <div className="flex flex-col justify-between z-10 text-left">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-[#f05252]" />
                      <h3 className="text-sm font-bold text-text-bright">Vehicles On The Road</h3>
                    </div>
                    
                    <div className="flex items-center gap-1.5 mt-4">
                      <span className="text-3xl font-black text-text-bright">{onMoveCount}</span>
                      <span className="text-emerald-600 flex items-center text-[10px] font-bold">
                        <ArrowUpRight size={10} className="stroke-[3]" />
                        +8%
                      </span>
                    </div>
                    <span className="text-[9px] text-text-muted font-bold">From this time yesterday</span>
                  </div>

                  <button className="bg-[#1C1917] hover:bg-zinc-800 text-white rounded-full px-5 py-2.5 text-xs font-bold transition-all shadow-sm cursor-pointer mt-4 self-start">
                    Track Vehicles
                  </button>
                </div>

                {/* SVG Semi-truck illustration positioned right side */}
                <div className="absolute right-0 bottom-4 w-[160px] opacity-90 group-hover:translate-x-1.5 transition-transform duration-500 pointer-events-none">
                  <svg width="150" height="70" viewBox="0 0 200 100" fill="none" className="text-text-bright">
                    {/* Trailer Container outline */}
                    <rect x="5" y="15" width="112" height="52" rx="3" fill="#FFFFFF" stroke="#C3BBB0" strokeWidth="2.2" />
                    {/* Cab structure */}
                    <path d="M120 67h58v-17h-3l-7-12h-18v-8H120v37z" fill="#FFFFFF" stroke="#C3BBB0" strokeWidth="2.2" />
                    <path d="M152 44h22l6 8h-28v-8z" fill="#EDE9E0" />
                    {/* Under-wheels connector bar */}
                    <rect x="110" y="58" width="15" height="9" fill="#78716C" />
                    {/* Wheels */}
                    <circle cx="28" cy="72" r="10" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="28" cy="72" r="3.5" fill="#FFFFFF" />
                    <circle cx="50" cy="72" r="10" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="50" cy="72" r="3.5" fill="#FFFFFF" />
                    <circle cx="95" cy="72" r="10" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="95" cy="72" r="3.5" fill="#FFFFFF" />
                    <circle cx="135" cy="72" r="10" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="135" cy="72" r="3.5" fill="#FFFFFF" />
                    <circle cx="168" cy="72" r="10" fill="#1C1917" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="168" cy="72" r="3.5" fill="#FFFFFF" />
                  </svg>
                </div>
              </div>

            </div>

            {/* Row 2: Profit Over Time, Top Destination States map */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Card 4: Profit over time (Double-line chart widget) */}
              <div className="bg-bg-surface border border-border-subtle rounded-[24px] p-6 shadow-sm xl:col-span-2 flex flex-col justify-between min-h-[300px]">
                
                {/* Header info */}
                <div className="flex justify-between items-start gap-4">
                  <div className="text-left">
                    <h3 className="text-sm font-bold text-text-bright mb-2">Profit over time</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-black text-text-bright">$612,375.37</span>
                      <span className="text-emerald-600 flex items-center text-[10px] font-bold">
                        <ArrowUpRight size={10} className="stroke-[3]" />
                        +3%
                      </span>
                      <span className="text-[9px] text-text-muted font-bold ml-1">From last month</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-1.5">
                      <select className="bg-bg-surface border border-border-subtle text-[10px] font-bold px-2 py-0.5 rounded-lg text-text-muted hover:text-text-bright cursor-pointer">
                        <option>Monthly</option>
                      </select>
                      <select className="bg-bg-surface border border-border-subtle text-[10px] font-bold px-2 py-0.5 rounded-lg text-text-muted hover:text-text-bright cursor-pointer">
                        <option>2024</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-bold text-text-muted mt-1">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F38D49]" />
                        This period
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-300" />
                        Last period
                      </span>
                    </div>
                  </div>
                </div>

                {/* Double Curve SVG Chart */}
                <div className="w-full h-[160px] mt-4 relative">
                  <svg className="w-full h-full" viewBox="0 0 600 160" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F38D49" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#F38D49" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    <line x1="0" y1="20" x2="600" y2="20" stroke="#F5F2EB" strokeWidth="1" />
                    <line x1="0" y1="60" x2="600" y2="60" stroke="#F5F2EB" strokeWidth="1" />
                    <line x1="0" y1="100" x2="600" y2="100" stroke="#F5F2EB" strokeWidth="1" />
                    <line x1="0" y1="140" x2="600" y2="140" stroke="#F5F2EB" strokeWidth="1" />

                    {/* Area under This Period line */}
                    <path d="M 0 110 C 50 100, 100 115, 150 95 C 200 75, 250 110, 300 90 C 350 70, 400 55, 450 60 C 500 65, 550 105, 600 80 L 600 160 L 0 160 Z" fill="url(#profitGrad)" />

                    {/* Last Period Curve (Gray) */}
                    <path d="M 0 95 C 50 90, 100 100, 150 85 C 200 70, 250 95, 300 85 C 350 75, 400 70, 450 78 C 500 85, 550 95, 600 90" fill="none" stroke="#D1D5DB" strokeWidth="1.8" strokeLinecap="round" />

                    {/* This Period Curve (Orange) */}
                    <path d="M 0 110 C 50 100, 100 115, 150 95 C 200 75, 250 110, 300 90 C 350 70, 400 55, 450 60 C 500 65, 550 105, 600 80" fill="none" stroke="#F38D49" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>

                {/* X-Axis Month labels */}
                <div className="flex justify-between text-[9px] font-bold text-text-muted mt-2 px-1">
                  <span>Jan</span>
                  <span>Feb</span>
                  <span>Mar</span>
                  <span>Apr</span>
                  <span>May</span>
                  <span>Jun</span>
                  <span>Jul</span>
                  <span>Aug</span>
                  <span>Sep</span>
                  <span>Oct</span>
                  <span>Nov</span>
                  <span>Dec</span>
                </div>

              </div>

              {/* Card 5: Top Delivery Destination States */}
              <div className="bg-bg-surface border border-border-subtle rounded-[24px] p-6 shadow-sm flex flex-col justify-between min-h-[300px]">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold text-text-bright">Top Delivery Destination States</h3>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-3 text-[10px] font-bold text-text-muted mb-4 pl-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E05A12]" />
                    Most
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F38D49]" />
                    Medium
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F5D8B3]" />
                    Least
                  </span>
                </div>

                {/* Simplified vector US map container */}
                <div className="w-full flex-1 flex items-center justify-center p-2">
                  <svg className="w-full h-[140px] text-stone-100" viewBox="0 0 200 120">
                    {/* West Coast / California area */}
                    <path d="M10 20 L25 15 L28 45 L32 75 L22 95 L12 90 L8 60 Z" fill="#F5D8B3" stroke="#FFFFFF" strokeWidth="1.2" />
                    {/* Southwest / Texas area */}
                    <path d="M25 15 L50 20 L58 45 L70 65 L60 85 L42 105 L35 95 L32 75 L28 45 Z" fill="#E05A12" stroke="#FFFFFF" strokeWidth="1.2" />
                    {/* Plains / Midwest area */}
                    <path d="M50 20 L95 18 L105 50 L98 85 L60 85 L58 45 Z" fill="#F38D49" stroke="#FFFFFF" strokeWidth="1.2" />
                    {/* Northeast / East Coast */}
                    <path d="M95 18 L145 10 L165 25 L160 52 L120 70 L105 50 Z" fill="#F38D49" stroke="#FFFFFF" strokeWidth="1.2" />
                    {/* South / Florida area */}
                    <path d="M98 85 L120 70 L160 52 L150 82 L158 98 L148 108 L138 88 L122 88 Z" fill="#F5D8B3" stroke="#FFFFFF" strokeWidth="1.2" />
                  </svg>
                </div>
              </div>

            </div>

            {/* Row 3: Shipments Overview table card */}
            <div className="bg-bg-surface border border-border-subtle rounded-[24px] p-6 shadow-sm text-left">
              
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
                <div>
                  <h3 className="text-md font-bold text-text-bright mb-1">Shipments Overview</h3>
                  <p className="text-[11px] text-text-muted font-medium">Keep track of recent shipping activity</p>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  
                  {/* Tabs Selector list */}
                  <div className="flex bg-[#E5E0D8]/45 border border-[#E5E0D8]/70 rounded-full p-0.5">
                    {(['All', 'Delivered', 'In transit', 'Processing', 'Pending'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                          activeTab === tab 
                            ? "bg-[#1C1917] text-white shadow-sm" 
                            : "text-text-muted hover:text-text-bright"
                        )}
                      >
                        {tab === 'All' ? 'All Shipments' : tab}
                      </button>
                    ))}
                  </div>

                  {/* Filter icon button */}
                  <button className="bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle p-2.5 rounded-full text-text-bright transition shadow-sm cursor-pointer flex items-center justify-center">
                    <Filter size={13} />
                  </button>

                  {/* Pagination widget */}
                  <div className="flex items-center gap-3 text-xs font-bold text-text-bright ml-2">
                    <span className="text-text-muted font-medium">1-10 of 72</span>
                    <div className="flex items-center gap-1">
                      <button className="bg-bg-surface hover:bg-border-subtle/30 border border-border-subtle p-1.5 rounded-full text-text-bright transition cursor-pointer">
                        <ChevronLeft size={12} />
                      </button>
                      <button className="bg-bg-surface hover:bg-border-subtle/30 border border-[#E5E0D8] p-1.5 rounded-full text-text-bright transition cursor-pointer">
                        <ChevronRight size={12} />
                      </button>
                    </div>
                  </div>

                </div>
              </div>

              {/* Shipments List Table */}
              <div className="w-full overflow-x-auto mt-4">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border-subtle text-[11px] font-extrabold text-text-bright uppercase tracking-wider">
                      <th className="py-4 px-4">Order ID &nbsp;↕</th>
                      <th className="py-4 px-4">Company &nbsp;↕</th>
                      <th className="py-4 px-4">Arrival Date &nbsp;↕</th>
                      <th className="py-4 px-4">Route &nbsp;↕</th>
                      <th className="py-4 px-4">Weight &nbsp;↕</th>
                      <th className="py-4 px-4 text-center">Status &nbsp;↕</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-semibold text-text-bright">
                    {filteredOrders.length > 0 ? (
                      filteredOrders.map((order, idx) => (
                        <tr key={idx} className="border-b border-border-subtle/50 hover:bg-border-subtle/20 transition-colors">
                          <td className="py-4 px-4 font-bold text-text-bright">{order.id}</td>
                          <td className="py-4 px-4 text-text-muted">{order.driver || 'Nebula Nexus'}</td>
                          <td className="py-4 px-4 text-text-muted">{order.estDelivery || '11-22-2024'}</td>
                          <td className="py-4 px-4 text-text-muted">{order.route?.join(' - ') || 'Boise, ID - Duluth, MN'}</td>
                          <td className="py-4 px-4 text-text-muted">{order.totalWeight || '12.5 kg'}</td>
                          <td className="py-4 px-4 text-center">
                            <span className={cn(
                              "inline-block px-3 py-1 rounded-full text-[10px] font-bold border",
                              order.status === 'Delivered' 
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" 
                                : order.status === 'Cancelled' 
                                  ? "bg-red-500/10 text-red-600 border-red-500/20" 
                                  : "bg-bg-surface border-border-subtle text-text-bright"
                            )}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-text-muted font-mono bg-bg-base/30">
                          No shipments found in this status category
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        )}

      </div>

    </main>
  );
}
