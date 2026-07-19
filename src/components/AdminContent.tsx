import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { checkConnection, initializeSchema } from '../lib/db';
import { hashPassword } from '../lib/auth';
import { getAvatarUrl } from '../lib/avatar';
import { 
  Loader2, 
  Users, 
  Shield, 
  Settings, 
  UserPlus, 
  Trash2, 
  Key, 
  Truck, 
  Edit2, 
  X, 
  Check, 
  Lock, 
  Sliders, 
  Plus, 
  Search, 
  Filter, 
  RefreshCw, 
  Database,
  Cpu,
  Ban,
  CheckCircle2,
  Link as LinkIcon,
  HardDrive,
  Upload,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronRight,
  Building2,
  Warehouse,
  Cog,
  Briefcase,
  Wrench
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const DASHBOARD_MODULES = [
  { id: 'dashboard', label: 'Main Dashboard', desc: 'Overview, widgets & metrics' },
  { id: 'orders', label: 'Orders Logistics', desc: 'Deliveries, dispatch & order lists' },
  { id: 'vehicles', label: 'Vehicles Manager', desc: 'Fleet list, maintenance dates & stats' },
  { id: 'truckers', label: 'Truckers / Staff', desc: 'Trucker performance & driver stats' },
  { id: 'drivers', label: 'Drivers Directory', desc: 'Driver records, NRC & vehicle linkage' },
  { id: 'tracking', label: 'Live Telemetry Map', desc: 'GPS tracking, locations & map widget' },
  { id: 'workshop', label: 'Workshop Logs', desc: 'Critical, major, & minor mechanical logs' },
  { id: 'reports', label: 'Reports Hub', desc: 'Generate reports, fuel logs & trip records' },
  { id: 'finance', label: 'Finance Ledger', desc: 'Expenses tracking & operational billing' },
  { id: 'analytics', label: 'Analytics Console', desc: 'Core logistics metrics charts' },
  { id: 'admin', label: 'Administration Console', desc: 'Roles, provisioning, rights & configurations' }
];

export function AdminContent() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'provisioning' | 'permissions' | 'fleet' | 'security' | 'drivers' | 'targets' | 'database'>('provisioning');
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Profile management modals
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<any>(null);
  
  // Profile filter/search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedDepartments, setExpandedDepartments] = useState<string[]>([]);

  // Drivers states
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any>(null);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkingDriver, setLinkingDriver] = useState<any>(null);

  const [driverFormData, setDriverFormData] = useState({
    full_name: '',
    nrc: '',
    phone: '',
    assigned_officer_id: '',
    vehicle_id: ''
  });

  // Profile form state
  const [formData, setFormData] = useState({
    full_name: '',
    department: 'Trucking',
    system_role: 'OFFICER',
    status: 'ACTIVE',
    contact_phone: '',
    contact_email: '',
    nrc: '',
    gender: '',
    avatar_style: '',
    password: ''
  });

  // Local configurations and edits states
  const [localRolePermissions, setLocalRolePermissions] = useState<Record<string, string[]>>({});
  const [localUserOverrides, setLocalUserOverrides] = useState<Record<string, string[]>>({});
  const [selectedOverrideUser, setSelectedOverrideUser] = useState<string>('');
  
  const [localFleetAllocations, setLocalFleetAllocations] = useState<Record<string, { profile_id: string | null; telemetry_modules: string[] }>>({});
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [fleetTabMode, setFleetTabMode] = useState<'bulk' | 'telemetry'>('bulk');
  const [selectedBulkOfficer, setSelectedBulkOfficer] = useState<string>('');
  const [bulkSelectedVehicles, setBulkSelectedVehicles] = useState<Set<string>>(new Set());
  const [bulkSaving, setBulkSaving] = useState(false);

  const [localSecurityRights, setLocalSecurityRights] = useState<Record<string, { speed_override: boolean; engine_stop: boolean; remote_lockout: boolean; maintenance_release: boolean }>>({});
  
  // Code generation state
  const [generateForm, setGenerateForm] = useState({
    type: 'speed_override',
    target_vehicle: '',
    authorized_by: ''
  });
  const [generatedCodeResult, setGeneratedCodeResult] = useState<any>(null);

  // Database management state
  const [dbStatus, setDbStatus] = useState<{ connected: boolean; message: string } | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationLog, setMigrationLog] = useState<string[]>([]);

  const addLog = (msg: string) => setMigrationLog(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const triggerAlert = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => setShowNotification(null), 3000);
  };

  // Queries
  const { data: profiles, isLoading: loadingProfiles } = useQuery({
    queryKey: ['profilesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const { data: vehicles, isLoading: loadingVehicles } = useQuery({
    queryKey: ['vehiclesData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vehicles').select('*').order('id', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { data: configData, isLoading: loadingConfig, refetch: refetchConfig } = useQuery({
    queryKey: ['adminConfig'],
    queryFn: async () => {
      const { data: rolePerms, error: rErr } = await supabase.from('module_permissions').select('*');
      if (rErr) throw rErr;
      const { data: userOverrides, error: oErr } = await supabase.from('user_permissions_override').select('*');
      if (oErr) throw oErr;
      const { data: fleetAllocs, error: fErr } = await supabase.from('fleet_allocations').select('*');
      if (fErr) throw fErr;
      const { data: secRights, error: sErr } = await supabase.from('security_rights').select('*');
      if (sErr) throw sErr;
      const { data: secCodes, error: cErr } = await supabase.from('security_codes').select('*').order('created_at', { ascending: false });
      if (cErr) throw cErr;
      const { data: driverTargets, error: dtErr } = await supabase.from('driver_targets').select('*');
      if (dtErr) throw dtErr;

      const role_module_permissions: Record<string, string[]> = {};
      rolePerms?.forEach(p => { role_module_permissions[p.role] = p.modules; });
      const user_module_overrides: Record<string, string[]> = {};
      userOverrides?.forEach(o => { user_module_overrides[o.profile_id] = o.modules; });
      const fleet_allocations: Record<string, { profile_id: string | null; telemetry_modules: string[] }> = {};
      fleetAllocs?.forEach(fa => { fleet_allocations[fa.vehicle_id] = { profile_id: fa.profile_id, telemetry_modules: fa.telemetry_modules }; });
      const security_rights: Record<string, { speed_override: boolean; engine_stop: boolean; remote_lockout: boolean; maintenance_release: boolean }> = {};
      secRights?.forEach(sr => { security_rights[sr.profile_id] = { speed_override: sr.speed_override, engine_stop: sr.engine_stop, remote_lockout: sr.remote_lockout, maintenance_release: sr.maintenance_release }; });

      return { role_module_permissions, user_module_overrides, fleet_allocations, security_rights, security_codes: secCodes || [], driver_targets: driverTargets || [] };
    }
  });

  const { data: driversData, isLoading: loadingDrivers, refetch: refetchDrivers } = useQuery({
    queryKey: ['driversData'],
    queryFn: async () => {
      const { data, error } = await supabase.from('drivers').select('*').order('full_name', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  // Sync loaded configs into local state variables for editing
  useEffect(() => {
    if (configData) {
      setLocalRolePermissions(configData.role_module_permissions || {});
      setLocalUserOverrides(configData.user_module_overrides || {});
      setLocalFleetAllocations(configData.fleet_allocations || {});
      setLocalSecurityRights(configData.security_rights || {});
    }
  }, [configData]);

  // Mutations
  const saveProfileMutation = useMutation({
    mutationFn: async (profile: any) => {
      const { id, full_name, department, system_role, status, contact_phone, contact_email, nrc, gender, avatar_style, password } = profile;
      const password_hash = password ? await hashPassword(password) : null;
      const { error } = await supabase.rpc('admin_upsert_profile', {
        p_id: id || null,
        p_full_name: full_name || null,
        p_department: department || null,
        p_system_role: system_role || 'OFFICER',
        p_status: status || 'ACTIVE',
        p_contact_phone: contact_phone || null,
        p_contact_email: contact_email || null,
        p_nrc: nrc || null,
        p_gender: gender || null,
        p_avatar_style: avatar_style || null,
        p_password_hash: password_hash,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profilesData'] });
      setIsProfileModalOpen(false);
      setEditingProfile(null);
      triggerAlert("User Profile saved successfully");
    },
    onError: (err: any) => {
      triggerAlert(`Error saving profile: ${err.message}`);
    }
  });

  const deleteProfileMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('admin_delete_profile', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profilesData'] });
      triggerAlert("User Profile deleted successfully");
    },
    onError: (err: any) => {
      triggerAlert(`Error deleting profile: ${err.message}`);
    }
  });

  // Provision modal actions
  const openCreateModal = () => {
    setEditingProfile(null);
    setFormData({ full_name: '', department: 'Trucking', system_role: 'OFFICER', status: 'ACTIVE', contact_phone: '', contact_email: '', nrc: '', gender: '', avatar_style: '', password: '' });
    setIsProfileModalOpen(true);
  };

  const openEditModal = (profile: any) => {
    setEditingProfile(profile);
    setFormData({ full_name: profile.full_name || '', department: profile.department || 'Trucking', system_role: profile.system_role || 'OFFICER', status: profile.status || 'ACTIVE', contact_phone: profile.contact_phone || '', contact_email: profile.contact_email || '', nrc: profile.nrc || '', gender: profile.gender || '', avatar_style: profile.avatar_style || '', password: '' });
    setIsProfileModalOpen(true);
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name.trim() || !formData.department || !formData.system_role) {
      triggerAlert("Full Name, Department, and System Role are required.");
      return;
    }
    saveProfileMutation.mutate({ ...formData, id: editingProfile?.id });
  };

  // Drivers handlers
  const openDriverCreateModal = () => {
    setEditingDriver(null);
    setDriverFormData({ full_name: '', nrc: '', phone: '', assigned_officer_id: '', vehicle_id: '' });
    setIsDriverModalOpen(true);
  };

  const openDriverEditModal = (drv: any) => {
    setEditingDriver(drv);
    setDriverFormData({ full_name: drv.full_name || '', nrc: drv.nrc || '', phone: drv.phone || '', assigned_officer_id: drv.assigned_officer_id || '', vehicle_id: drv.vehicle_id || '' });
    setIsDriverModalOpen(true);
  };

  const openLinkModal = (drv: any) => {
    setLinkingDriver(drv);
    setDriverFormData({ full_name: drv.full_name || '', nrc: drv.nrc || '', phone: drv.phone || '', assigned_officer_id: drv.assigned_officer_id || '', vehicle_id: drv.vehicle_id || '' });
    setIsLinkModalOpen(true);
  };

  const handleDriverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        full_name: driverFormData.full_name,
        nrc: driverFormData.nrc,
        phone: driverFormData.phone,
        assigned_officer_id: driverFormData.assigned_officer_id || null,
        vehicle_id: driverFormData.vehicle_id || null
      };
      if (editingDriver?.id) payload.id = editingDriver.id;

      if (payload.id) {
        await supabase.from('drivers').update(payload).eq('id', payload.id);
      } else {
        await supabase.from('drivers').insert([payload]);
      }

      if (driverFormData.vehicle_id) {
        await supabase.from('vehicles').update({
          driver: driverFormData.full_name,
          driver_phone: driverFormData.phone,
          driver_nrc: driverFormData.nrc
        }).eq('id', driverFormData.vehicle_id);
        queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      }

      setIsDriverModalOpen(false);
      setIsLinkModalOpen(false);
      await refetchDrivers();
      triggerAlert(editingDriver ? "Driver updated successfully." : "Driver registered successfully.");
    } catch (err: any) {
      triggerAlert(`Error saving driver: ${err.message}`);
    }
  };

  const handleDriverDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this driver?")) {
      try {
        await supabase.from('drivers').delete().eq('id', id);
        await refetchDrivers();
        triggerAlert("Driver deleted.");
      } catch (err: any) {
        triggerAlert(`Error: ${err.message}`);
      }
    }
  };

  // Permissions handlers
  const handleRolePermChange = (role: string, moduleId: string, checked: boolean) => {
    setLocalRolePermissions(prev => {
      const curr = prev[role] || [];
      const updated = checked ? [...curr, moduleId] : curr.filter(id => id !== moduleId);
      return { ...prev, [role]: updated };
    });
  };

  const handleUserOverrideChange = (profileId: string, moduleId: string, checked: boolean) => {
    setLocalUserOverrides(prev => {
      const curr = prev[profileId] || [];
      const updated = checked ? [...curr, moduleId] : curr.filter(id => id !== moduleId);
      return { ...prev, [profileId]: updated };
    });
  };

  const submitPermissions = async () => {
    try {
      for (const [role, modules] of Object.entries(localRolePermissions)) {
        await supabase.from('module_permissions').upsert({ role, modules, updated_at: new Date().toISOString() });
      }
      for (const [profile_id, modules] of Object.entries(localUserOverrides)) {
        await supabase.from('user_permissions_override').upsert({ profile_id, modules, updated_at: new Date().toISOString() });
      }
      await refetchConfig();
      triggerAlert("Module access permissions updated and saved.");
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    }
  };

  // Fleet allocation handlers
  const handleFleetDriverChange = (vehicleId: string, profileId: string) => {
    setLocalFleetAllocations(prev => {
      const existing = prev[vehicleId] || { profile_id: null, telemetry_modules: ['gps', 'speed'] };
      return { ...prev, [vehicleId]: { ...existing, profile_id: profileId || null } };
    });
  };

  const handleFleetTelemetryToggle = (vehicleId: string, streamId: string, checked: boolean) => {
    setLocalFleetAllocations(prev => {
      const existing = prev[vehicleId] || { profile_id: null, telemetry_modules: [] };
      const streams = existing.telemetry_modules || [];
      const updated = checked ? [...streams, streamId] : streams.filter(s => s !== streamId);
      return { ...prev, [vehicleId]: { ...existing, telemetry_modules: updated } };
    });
  };

  const submitFleetAllocations = async () => {
    try {
      for (const [vehicle_id, alloc] of Object.entries(localFleetAllocations)) {
        const val = alloc as { profile_id: string | null; telemetry_modules: string[] };
        await supabase.from('fleet_allocations').upsert({
          vehicle_id, profile_id: val.profile_id, telemetry_modules: val.telemetry_modules, updated_at: new Date().toISOString()
        });
      }
      if (selectedVehicleId) {
        const allocation = localFleetAllocations[selectedVehicleId];
        const driverProfile = profiles?.find(p => p.id === allocation?.profile_id);
        await supabase.from('vehicles').update({
          driver: driverProfile ? driverProfile.full_name : '',
          driver_phone: driverProfile ? driverProfile.contact_phone : '',
          driver_nrc: driverProfile ? driverProfile.nrc : ''
        }).eq('id', selectedVehicleId);
        queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      }
      await refetchConfig();
      triggerAlert("Fleet allocation & telemetry streams updated.");
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    }
  };

  const toggleBulkVehicle = (vehicleId: string) => {
    setBulkSelectedVehicles(prev => {
      const next = new Set(prev);
      if (next.has(vehicleId)) next.delete(vehicleId);
      else next.add(vehicleId);
      return next;
    });
  };

  const toggleAllBulkVehicles = () => {
    if (bulkSelectedVehicles.size === vehicles?.length) {
      setBulkSelectedVehicles(new Set());
    } else {
      setBulkSelectedVehicles(new Set(vehicles?.map((v: any) => v.id) || []));
    }
  };

  const submitBulkAssign = async () => {
    if (!selectedBulkOfficer || bulkSelectedVehicles.size === 0) {
      triggerAlert("Select an officer and at least one vehicle.");
      return;
    }
    setBulkSaving(true);
    try {
      const officer = profiles?.find((p: any) => p.id === selectedBulkOfficer);
      for (const vehicleId of bulkSelectedVehicles) {
        const existing = localFleetAllocations[vehicleId];
        await supabase.from('fleet_allocations').upsert({
          vehicle_id: vehicleId,
          profile_id: selectedBulkOfficer,
          telemetry_modules: existing?.telemetry_modules || ['gps', 'speed'],
          updated_at: new Date().toISOString()
        });
        await supabase.from('vehicles').update({
          driver: officer?.full_name || '',
          driver_phone: officer?.contact_phone || '',
          driver_nrc: officer?.nrc || ''
        }).eq('id', vehicleId);
      }
      queryClient.invalidateQueries({ queryKey: ['vehiclesData'] });
      await refetchConfig();
      triggerAlert(`Assigned ${officer?.full_name} to ${bulkSelectedVehicles.size} vehicle${bulkSelectedVehicles.size > 1 ? 's' : ''}.`);
      setBulkSelectedVehicles(new Set());
      setSelectedBulkOfficer('');
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    } finally {
      setBulkSaving(false);
    }
  };

  // Security rights handlers
  const handleSecurityRightToggle = (profileId: string, rightField: string, checked: boolean) => {
    setLocalSecurityRights(prev => {
      const existing = prev[profileId] || { speed_override: false, engine_stop: false, remote_lockout: false, maintenance_release: false };
      return { ...prev, [profileId]: { ...existing, [rightField]: checked } };
    });
  };

  const submitSecurityRights = async () => {
    try {
      for (const [profile_id, rights] of Object.entries(localSecurityRights)) {
        const val = rights as any;
        await supabase.from('security_rights').upsert({
          profile_id, speed_override: val.speed_override, engine_stop: val.engine_stop,
          remote_lockout: val.remote_lockout, maintenance_release: val.maintenance_release,
          updated_at: new Date().toISOString()
        });
      }
      await refetchConfig();
      triggerAlert("Staff security rights configured successfully.");
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    }
  };

  const handleGenerateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generateForm.target_vehicle) {
      triggerAlert("Please select a target vehicle plate.");
      return;
    }
    try {
      const code = `SEC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const { data, error } = await supabase.from('security_codes').insert({
        code, type: generateForm.type, target_vehicle: generateForm.target_vehicle,
        authorized_by: generateForm.authorized_by || null, status: 'ACTIVE'
      }).select().single();
      if (error) throw error;
      setGeneratedCodeResult(data);
      await refetchConfig();
      triggerAlert("New Security Override Code Generated!");
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    }
  };

  const handleRevokeCode = async (codeId: string) => {
    try {
      await supabase.from('security_codes').update({ status: 'REVOKED' }).eq('id', codeId);
      await refetchConfig();
      if (generatedCodeResult && generatedCodeResult.id === codeId) {
        setGeneratedCodeResult(prev => prev ? { ...prev, status: 'REVOKED' } : null);
      }
      triggerAlert("Security Code Revoked.");
    } catch (e: any) {
      triggerAlert(`Error: ${e.message}`);
    }
  };

  // Database management handlers
  const handleCheckConnection = async () => {
    addLog("Checking Supabase connection...");
    const result = await checkConnection();
    setDbStatus(result);
    addLog(result.connected ? "Connected to Supabase" : `FAILED: ${result.message}`);
  };

  const handleInitializeSchema = async () => {
    setIsMigrating(true);
    addLog("Creating database tables...");
    const result = await initializeSchema();
    addLog(result.message);
    if (result.success) {
      addLog("All tables created successfully!");
    } else if (result.message === 'NEED_MIGRATION') {
      addLog("The RPC function does not exist yet.");
      addLog("Run schema_complete.sql in Supabase SQL Editor first to create the RPC functions.");
      addLog("After that, this button will work automatically.");
    }
    setIsMigrating(false);
  };

  const runMigrationSQLDirect = async () => {
    addLog("Attempting direct table creation via individual table checks...");
    const tables = ['vehicles', 'tracking_logs', 'hourly_tracking', 'workshop_logs', 'dashboard_metrics', 'dashboard_shipments', 'dashboard_orders', 'dashboard_volume_data', 'module_permissions', 'user_permissions_override', 'fleet_allocations', 'security_rights', 'security_codes', 'drivers'];
    let created = 0;
    for (const table of tables) {
      try {
        const { error } = await supabase.from(table).select('count', { count: 'exact', head: true });
        if (error && error.message.includes('does not exist')) {
          addLog(`Table "${table}" does not exist. Create it via Supabase SQL Editor.`);
        } else if (!error) {
          created++;
        }
      } catch { }
    }
    addLog(`Verified ${created}/${tables.length} tables exist.`);
    if (created < tables.length) {
      addLog("Run schema_complete.sql in Supabase SQL Editor to create missing tables.");
    }
  };

  // Filtered profiles for Accounts Provisioning
  const filteredProfiles = profiles?.filter((p: any) => {
    const matchesSearch = searchQuery ? (p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || (p.contact_email && p.contact_email.toLowerCase().includes(searchQuery.toLowerCase())) || (p.nrc && p.nrc.includes(searchQuery))) : true;
    const matchesStatus = statusFilter ? p.status === statusFilter : true;
    return matchesSearch && matchesStatus;
  });

  const departments = filteredProfiles?.reduce((acc: { dept: string; users: any[] }[], p: any) => {
    const d = p.department || 'Unassigned';
    const existing = acc.find(g => g.dept === d);
    if (existing) { existing.users.push(p); } else { acc.push({ dept: d, users: [p] }); }
    return acc;
  }, []).sort((a: any, b: any) => a.dept.localeCompare(b.dept)) || [];

  // Auto-expand all departments when profiles change
  const allDepts = departments.map((d: any) => d.dept);
  if (JSON.stringify(allDepts) !== JSON.stringify(expandedDepartments) && expandedDepartments.length === 0) {
    setTimeout(() => setExpandedDepartments(allDepts), 0);
  }

  const toggleDept = (dept: string) => {
    setExpandedDepartments(prev => prev.includes(dept) ? prev.filter(d => d !== dept) : [...prev, dept]);
  };

  const DEPT_CONFIG: Record<string, { icon: any; color: string }> = {
    'Trucking': { icon: Truck, color: '#3B82F6' },
    'Operations': { icon: Cog, color: '#8B5CF6' },
    'Dispatch': { icon: Warehouse, color: '#F59E0B' },
    'Management': { icon: Briefcase, color: '#10B981' },
    'Workshop': { icon: Wrench, color: '#EF4444' },
  };

  return (
    <main className="flex-1 flex flex-col h-full bg-bg-base overflow-hidden relative font-sans">
      
      {/* Toast Alert Notification */}
      {showNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2563EB] text-white font-mono text-xs font-bold px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-200">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0">
            <circle cx="12" cy="12" r="10" stroke="#34d399" strokeWidth="2" fill="none" strokeDasharray="62.83" strokeDashoffset="62.83" style={{ animation: 'circleDraw 0.4s ease-out forwards' }} />
            <path d="M8 12l3 3 5-5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray="12" strokeDashoffset="12" style={{ animation: 'checkDraw 0.3s ease-out 0.3s forwards' }} />
          </svg>
          {showNotification}
        </div>
      )}

      <style>{`
        @keyframes circleDraw { to { stroke-dashoffset: 0; } }
        @keyframes checkDraw { to { stroke-dashoffset: 0; } }
      `}</style>

      {/* Header section */}
      <header className="px-6 py-5 flex items-center justify-between border-b border-border-subtle bg-bg-sidebar">
        <div>
          <div className="flex items-center text-xs font-semibold text-text-muted mb-1">
            <span>Kinetic Labs</span>
            <span className="mx-2">/</span>
            <span className="text-text-bright">Administration Console</span>
            {dbStatus && (
              <span className={cn(
                "ml-3 px-2 py-0.5 rounded-full text-[9px] border flex items-center gap-1 font-mono",
                dbStatus.connected ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"
              )}>
                <span className={cn("w-1.5 h-1.5 rounded-full", dbStatus.connected ? "bg-emerald-500" : "bg-red-500 animate-pulse")} />
                {dbStatus.connected ? 'Supabase Connected' : 'DB Error'}
              </span>
            )}
          </div>
          <h1 className="text-lg font-bold text-text-bright tracking-tight">Security & Console Controls</h1>
        </div>
        
        {activeTab === 'provisioning' && (
          <button onClick={openCreateModal} className="bg-text-bright text-bg-base px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer">
            <UserPlus size={16} /> Provision New User
          </button>
        )}
        {activeTab === 'drivers' && (
          <button onClick={openDriverCreateModal} className="bg-text-bright text-bg-base px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer">
            <UserPlus size={16} /> Register New Driver
          </button>
        )}
      </header>

      {/* Navigation Tabs */}
      <div className="px-8 border-b border-border-subtle bg-bg-sidebar/50 flex gap-6 overflow-x-auto">
        <button onClick={() => setActiveTab('provisioning')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'provisioning' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Users size={14} /> Accounts
        </button>
        <button onClick={() => setActiveTab('permissions')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'permissions' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Shield size={14} /> Permissions
        </button>
        <button onClick={() => setActiveTab('fleet')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'fleet' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Truck size={14} /> Fleet
        </button>
        <button onClick={() => setActiveTab('drivers')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'drivers' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <LinkIcon size={14} /> Drivers
        </button>
        <button onClick={() => setActiveTab('security')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'security' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Key size={14} /> Security
        </button>
        <button onClick={() => setActiveTab('targets')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'targets' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Sliders size={14} /> Targets
        </button>
        <button onClick={() => setActiveTab('database')} className={cn("py-4 text-xs font-bold border-b-2 px-1 transition-all cursor-pointer flex items-center gap-2 shrink-0", activeTab === 'database' ? "border-text-bright text-text-bright font-black" : "border-transparent text-text-muted hover:text-text-bright")}>
          <Database size={14} /> Database
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-8">

        {/* TAB: ACCOUNTS PROVISIONING */}
        {activeTab === 'provisioning' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400"><Users size={22} /></div>
                <div><div className="text-xl font-bold text-text-bright">{profiles?.length || 0}</div><div className="text-xs text-text-muted font-medium">Registered Staff</div></div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400"><CheckCircle2 size={22} /></div>
                <div><div className="text-xl font-bold text-text-bright">{profiles?.filter((p: any) => p.status === 'ACTIVE').length || 0}</div><div className="text-xs text-text-muted font-medium">Active Accounts</div></div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400"><Sliders size={22} /></div>
                <div><div className="text-xl font-bold text-text-bright">{profiles?.filter((p: any) => p.department === 'Trucking').length || 0}</div><div className="text-xs text-text-muted font-medium">Drivers / Trucking</div></div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400"><Shield size={22} /></div>
                <div><div className="text-xl font-bold text-text-bright">{profiles?.filter((p: any) => p.system_role === 'ADMIN' || p.system_role === 'MANAGEMENT').length || 0}</div><div className="text-xs text-text-muted font-medium">Privileged Administrators</div></div>
              </div>
              <div className="bg-bg-surface border border-border-subtle p-6 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400"><Clock size={22} /></div>
                <div><div className="text-xl font-bold text-text-bright">{profiles?.filter((p: any) => p.onboarding_status === 'PENDING').length || 0}</div><div className="text-xs text-text-muted font-medium">Pending Approvals</div></div>
              </div>
            </div>

            <div className="bg-bg-surface border border-border-subtle rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
              <div className="relative w-full md:w-96 group">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-text-bright transition-colors" />
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by name, email or NRC..." className="w-full bg-bg-base border border-border-subtle rounded-xl py-2.5 pl-11 pr-4 text-xs text-text-bright focus:outline-none focus:border-text-bright/20 transition-all font-sans" />
              </div>
              <div className="flex w-full md:w-auto gap-3">
                <div className="flex items-center gap-1.5 bg-bg-base border border-border-subtle rounded-xl px-3 py-1">
                  <Filter size={12} className="text-text-muted" />
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-transparent border-none text-xs text-text-bright focus:outline-none py-1.5 cursor-pointer">
                    <option value="">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                </div>
                <button
                  onClick={() => setExpandedDepartments(expandedDepartments.length === departments.length ? [] : allDepts)}
                  className="flex items-center gap-1.5 bg-bg-base border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright hover:border-text-bright/30 transition-all cursor-pointer"
                >
                  {expandedDepartments.length === departments.length ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  {expandedDepartments.length === departments.length ? 'Collapse All' : 'Expand All'}
                </button>
              </div>
            </div>

            {loadingProfiles ? (
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-12 text-center">
                <Loader2 className="animate-spin inline mr-2 text-text-muted" /> Loading profiles...
              </div>
            ) : departments.length > 0 ? (
              <div className="space-y-4">
                {departments.map((group: { dept: string; users: any[] }) => {
                  const isExpanded = expandedDepartments.includes(group.dept);
                  const cfg = DEPT_CONFIG[group.dept] || { icon: Building2, color: '#6B7280' };
                  const Icon = cfg.icon;
                  const roleBreakdown = group.users.reduce((acc: Record<string, number>, u: any) => {
                    acc[u.system_role] = (acc[u.system_role] || 0) + 1;
                    return acc;
                  }, {});

                  return (
                    <div key={group.dept} className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-2xl">
                      <button
                        onClick={() => toggleDept(group.dept)}
                        className="w-full flex items-center justify-between p-5 hover:bg-border-subtle/10 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${cfg.color}15`, color: cfg.color }}>
                            <Icon size={20} />
                          </div>
                          <div className="text-left">
                            <span className="text-sm font-bold text-text-bright">{group.dept}</span>
                            <span className="ml-3 text-xs text-text-muted font-mono">{group.users.length} user{group.users.length !== 1 ? 's' : ''}</span>
                          </div>
                          <div className="flex gap-2">
                            {Object.entries(roleBreakdown).map(([role, count]) => (
                              <span key={role} className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                                role === 'ADMIN' ? 'text-rose-400 bg-rose-500/10' :
                                role === 'MANAGEMENT' ? 'text-blue-400 bg-blue-500/10' :
                                'text-emerald-400 bg-emerald-500/10'
                              )}>
                                {count} {role}
                              </span>
                            ))}
                          </div>
                        </div>
                        {isExpanded ? <ChevronDown size={18} className="text-text-muted shrink-0" /> : <ChevronRight size={18} className="text-text-muted shrink-0" />}
                      </button>

                      {isExpanded && (
                        <div className="overflow-x-auto border-t border-border-subtle">
                          <table className="w-full text-xs text-left whitespace-nowrap">
                            <thead className="bg-bg-sidebar/30 text-[10px] uppercase font-bold text-text-muted tracking-widest">
                              <tr><th className="p-4 font-normal">Full Name</th><th className="p-4 font-normal">System Role</th><th className="p-4 font-normal">Contact Information</th><th className="p-4 font-normal">Status</th><th className="p-4 font-normal">Approval</th><th className="p-4 font-normal text-right">Actions</th></tr>
                            </thead>
                            <tbody className="divide-y divide-border-subtle">
                              {group.users.map((profile: any) => (
                                <tr key={profile.id} className="hover:bg-border-subtle/10 transition-colors">
                                  <td className="p-4">
                                    <div className="flex items-center gap-3">
                                      <img src={getAvatarUrl(profile.full_name, profile)} alt={profile.full_name} className="w-7 h-7 rounded-full bg-border-subtle border border-border-subtle" />
                                      <div><div className="font-bold text-text-bright">{profile.full_name}</div><div className="text-[10px] text-text-muted font-mono">ID: {profile.id.substring(0,8)}...</div></div>
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <span className={cn("font-bold text-[11px]", profile.system_role === 'ADMIN' ? 'text-rose-400' : profile.system_role === 'MANAGEMENT' ? 'text-blue-400' : 'text-emerald-400')}>{profile.system_role}</span>
                                  </td>
                                  <td className="p-4">
                                    <div className="space-y-1 font-mono text-[11px]">
                                      <div>Phone: <span className="text-text-bright">{profile.contact_phone || 'N/A'}</span></div>
                                      <div>Email: <span className="text-text-bright">{profile.contact_email || 'N/A'}</span></div>
                                      {profile.nrc && <div>NRC: <span className="text-text-bright">{profile.nrc}</span></div>}
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <span className={cn("px-2 py-0.5 rounded-full text-[10px] border uppercase font-bold", profile.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : profile.status === 'INACTIVE' ? "bg-zinc-500/10 text-text-muted border-zinc-500/20" : "bg-red-500/10 text-red-400 border-red-500/20")}>{profile.status}</span>
                                  </td>
                                  <td className="p-4">
                                    {profile.onboarding_status === 'PENDING' ? (
                                      <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-full text-[10px] border bg-amber-500/10 text-amber-400 border-amber-500/20 uppercase font-bold">Pending</span>
                                        <button
                                          onClick={async () => {
                                            if (!window.confirm(`Approve ${profile.full_name}?`)) return;
                                            await supabase.from('profiles').update({ onboarding_status: 'APPROVED' }).eq('id', profile.id);
                                            queryClient.invalidateQueries({ queryKey: ['profilesData'] });
                                            triggerAlert(`${profile.full_name} approved.`);
                                          }}
                                          className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer"
                                        >Approve</button>
                                      </div>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full text-[10px] border bg-emerald-500/10 text-emerald-400 border-emerald-500/20 uppercase font-bold">Approved</span>
                                    )}
                                  </td>
                                  <td className="p-4 text-right">
                                    <div className="flex justify-end gap-2">
                                      <button onClick={() => openEditModal(profile)} className="p-2 hover:text-text-bright text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer"><Edit2 size={13} /></button>
                                      <button onClick={() => { if (window.confirm(`Are you sure you want to delete ${profile.full_name}?`)) deleteProfileMutation.mutate(profile.id); }} className="p-2 hover:text-red-400 text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer"><Trash2 size={13} /></button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-bg-surface border border-border-subtle rounded-2xl p-12 text-center">
                <Building2 size={32} className="mx-auto text-text-muted mb-3" />
                <p className="text-sm text-text-muted font-mono">No profiles found matching search filters.</p>
              </div>
            )}
          </div>
        )}

        {/* TAB: MODULE ACCESS PERMISSIONS */}
        {activeTab === 'permissions' && (
          <div className="space-y-8">
            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <div className="mb-6 flex justify-between items-start">
                <div><h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-1">Core Modules & Role Mapping</h3><p className="text-xs text-text-muted">Configure access to visual dashboard tabs based on staff system roles.</p></div>
                <button onClick={submitPermissions} className="bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"><Check size={14} /> Save Permission Matrix</button>
              </div>
              {loadingConfig ? (
                <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-text-muted" /></div>
              ) : (
                <div className="overflow-x-auto border border-border-subtle rounded-2xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-bg-sidebar text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                      <tr><th className="p-4 font-medium">Module Name</th><th className="p-4 font-medium text-center">OFFICER</th><th className="p-4 font-medium text-center">MANAGEMENT</th><th className="p-4 font-medium text-center">ADMIN</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {DASHBOARD_MODULES.map(m => (
                        <tr key={m.id} className="hover:bg-border-subtle/5">
                          <td className="p-4"><div className="font-bold text-text-bright">{m.label}</div><div className="text-[10px] text-text-muted font-sans mt-0.5">{m.desc}</div></td>
                          {['OFFICER', 'MANAGEMENT', 'ADMIN'].map(role => {
                            const isChecked = (localRolePermissions[role] || []).includes(m.id);
                            return (<td key={role} className="p-4 text-center"><input type="checkbox" checked={isChecked} onChange={e => handleRolePermChange(role, m.id, e.target.checked)} className="w-4 h-4 rounded border-border-subtle bg-bg-base text-blue-600 focus:ring-blue-500 accent-blue-500 cursor-pointer" /></td>);
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-2">Individual User Module Overrides</h3>
              <p className="text-xs text-text-muted mb-5">Grant specific staff members access to modules outside of their standard system role requirements.</p>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4">
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-2">Select Target User</label>
                  <select value={selectedOverrideUser} onChange={e => setSelectedOverrideUser(e.target.value)} className="w-full bg-bg-base border border-border-subtle rounded-xl px-4 py-3 text-xs text-text-bright focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer">
                    <option value="">-- Choose User Profile --</option>
                    {profiles?.map((p: any) => (<option key={p.id} value={p.id}>{p.full_name} ({p.department} - {p.system_role})</option>))}
                  </select>
                </div>
                <div className="lg:col-span-8">
                  {selectedOverrideUser ? (
                    <div className="border border-border-subtle rounded-2xl p-5 bg-bg-base/30 space-y-4">
                      <div className="flex justify-between items-center pb-3 border-b border-border-subtle">
                        <span className="text-xs font-bold text-text-bright font-mono uppercase">Override permissions check-list</span>
                        <button onClick={submitPermissions} className="bg-blue-600 hover:bg-blue-700 text-white font-sans text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1"><Check size={12} /> Apply Override</button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {DASHBOARD_MODULES.map(m => {
                          const userOver = localUserOverrides[selectedOverrideUser] || [];
                          const userProfile = profiles?.find(p => p.id === selectedOverrideUser);
                          const rolePerm = userProfile ? (localRolePermissions[userProfile.system_role] || []) : [];
                          const hasAccessByRole = rolePerm.includes(m.id);
                          const isOverrideChecked = userOver.includes(m.id);
                          return (
                            <div key={m.id} className="flex items-center gap-3 bg-bg-surface border border-border-subtle p-3 rounded-xl">
                              <input type="checkbox" id={`over-${m.id}`} checked={hasAccessByRole || isOverrideChecked} disabled={hasAccessByRole} onChange={e => handleUserOverrideChange(selectedOverrideUser, m.id, e.target.checked)} className={cn("w-4 h-4 rounded border-border-subtle bg-bg-base text-blue-600 focus:ring-blue-500 accent-blue-500 cursor-pointer", hasAccessByRole && "opacity-50 cursor-not-allowed")} />
                              <label htmlFor={`over-${m.id}`} className="cursor-pointer select-none">
                                <div className="text-xs font-bold text-text-bright flex items-center gap-1.5">{m.label}{hasAccessByRole && (<span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-1 py-0.5 rounded font-mono uppercase font-black">Inherited</span>)}</div>
                                <p className="text-[10px] text-text-muted font-sans mt-0.5">{m.desc}</p>
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="border border-dashed border-border-subtle rounded-2xl p-10 text-center text-text-muted font-mono text-xs">Select a staff member from the left dropdown menu to configure custom module overrides.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: FLEET & TELEMETRY */}
        {activeTab === 'fleet' && (
          <div className="space-y-6">
            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-1">Fleet Operator Allocations</h3>
                  <p className="text-xs text-text-muted">Assign officers to vehicles and configure sensor telemetry.</p>
                </div>
                <div className="flex bg-bg-base border border-border-subtle rounded-xl overflow-hidden">
                  <button onClick={() => setFleetTabMode('bulk')} className={cn("px-4 py-2 text-xs font-bold transition-colors cursor-pointer", fleetTabMode === 'bulk' ? "bg-blue-600 text-white" : "text-text-muted hover:text-text-bright")}>Bulk Assign</button>
                  <button onClick={() => setFleetTabMode('telemetry')} className={cn("px-4 py-2 text-xs font-bold transition-colors cursor-pointer", fleetTabMode === 'telemetry' ? "bg-blue-600 text-white" : "text-text-muted hover:text-text-bright")}>Telemetry Config</button>
                </div>
              </div>

              {/* BULK ASSIGN MODE */}
              {fleetTabMode === 'bulk' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-bg-base border border-border-subtle rounded-2xl p-5 space-y-4">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Select Officer</label>
                        <select value={selectedBulkOfficer} onChange={e => setSelectedBulkOfficer(e.target.value)} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer">
                          <option value="">-- Choose officer --</option>
                          {profiles?.filter((p: any) => p.department === 'Trucking' || p.system_role === 'OFFICER').map((p: any) => (
                            <option key={p.id} value={p.id}>{p.full_name} ({p.department})</option>
                          ))}
                        </select>
                      </div>
                      {selectedBulkOfficer && (
                        <div className="bg-[#0E0E11] rounded-xl p-4 border border-white/5">
                          <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Currently assigned vehicles</p>
                          {(() => {
                            const assigned = vehicles?.filter((v: any) => {
                              const alloc = localFleetAllocations[v.id];
                              return alloc?.profile_id === selectedBulkOfficer;
                            }) || [];
                            if (assigned.length === 0) return <p className="text-xs text-text-muted italic">None</p>;
                            return (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {assigned.map((v: any) => (
                                  <span key={v.id} className="text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">{v.id}</span>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                    <button onClick={submitBulkAssign} disabled={!selectedBulkOfficer || bulkSelectedVehicles.size === 0 || bulkSaving} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-all cursor-pointer text-xs flex items-center justify-center gap-2">
                      {bulkSaving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                      {bulkSaving ? 'Saving...' : `Assign to ${bulkSelectedVehicles.size || ''} vehicle${bulkSelectedVehicles.size !== 1 ? 's' : ''}`}
                    </button>
                  </div>
                  <div className="lg:col-span-8 border border-border-subtle rounded-2xl overflow-hidden">
                    <div className="bg-bg-sidebar/50 px-4 py-3 border-b border-border-subtle flex items-center justify-between">
                      <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Select Vehicles</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-text-muted">{bulkSelectedVehicles.size} selected</span>
                        <button onClick={toggleAllBulkVehicles} className="text-[10px] text-blue-400 hover:text-blue-300 font-bold cursor-pointer">{bulkSelectedVehicles.size === vehicles?.length ? 'Deselect All' : 'Select All'}</button>
                      </div>
                    </div>
                    <div className="max-h-[420px] overflow-y-auto">
                      {loadingVehicles ? (
                        <div className="p-8 text-center"><Loader2 className="animate-spin inline text-text-muted" /></div>
                      ) : (
                        <div className="divide-y divide-border-subtle">
                          {vehicles?.map((v: any) => {
                            const allocation = localFleetAllocations[v.id] || { profile_id: null, telemetry_modules: [] };
                            const assignedOfficer = profiles?.find((p: any) => p.id === allocation.profile_id);
                            const isChecked = bulkSelectedVehicles.has(v.id);
                            return (
                              <label key={v.id} className={cn("flex items-center gap-4 px-4 py-3 cursor-pointer transition-colors", isChecked ? "bg-blue-600/[0.06]" : "hover:bg-border-subtle/10")}>
                                <input type="checkbox" checked={isChecked} onChange={() => toggleBulkVehicle(v.id)} className="w-4 h-4 rounded border-border-subtle bg-bg-base text-blue-600 accent-blue-500 cursor-pointer shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-xs text-text-bright">{v.id}</span>
                                    <span className="text-[10px] text-text-muted">—</span>
                                    <span className="text-[10px] text-text-muted truncate">{v.status}</span>
                                  </div>
                                  <div className="text-[10px] text-text-muted mt-0.5">
                                    {assignedOfficer ? (
                                      <span>Assigned: <span className="text-text-bright font-bold">{assignedOfficer.full_name}</span></span>
                                    ) : (
                                      <span className="italic">Unassigned</span>
                                    )}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TELEMETRY CONFIG MODE */}
              {fleetTabMode === 'telemetry' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 border border-border-subtle rounded-2xl overflow-hidden h-[420px] overflow-y-auto">
                    <div className="bg-bg-sidebar/50 px-4 py-3 border-b border-border-subtle text-[10px] font-bold text-text-muted uppercase tracking-wider">Select Vehicle Fleet</div>
                    {loadingVehicles ? (
                      <div className="p-8 text-center"><Loader2 className="animate-spin inline text-text-muted" /></div>
                    ) : (
                      <div className="divide-y divide-border-subtle bg-bg-base/20">
                        {vehicles?.map((v: any) => {
                          const allocation = localFleetAllocations[v.id] || { profile_id: null, telemetry_modules: [] };
                          const assignedDriver = profiles?.find(p => p.id === allocation.profile_id);
                          const activeStreamsCount = allocation.telemetry_modules?.length || 0;
                          const isSelected = selectedVehicleId === v.id;
                          return (
                            <button key={v.id} onClick={() => setSelectedVehicleId(v.id)} className={cn("w-full text-left p-4 flex justify-between items-center transition-colors cursor-pointer", isSelected ? "bg-blue-600/[0.06] border-l-4 border-blue-500" : "hover:bg-border-subtle/10 border-l-4 border-transparent")}>
                              <div>
                                <div className="font-mono font-bold text-xs text-text-bright">{v.id} -CAC {v.horse?.substring(3) || 'ZM'}</div>
                                <div className="text-[10px] text-text-muted font-sans mt-0.5">Driver: <span className="text-text-bright font-bold">{assignedDriver ? assignedDriver.full_name : (v.driver || 'Unassigned')}</span></div>
                              </div>
                              <div className="text-right">
                                <span className="inline-block text-[9px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold">{activeStreamsCount} Sensors</span>
                                <div className="text-[9px] text-text-muted font-mono mt-1">{v.status}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="lg:col-span-7">
                    {selectedVehicleId ? (
                      <div className="border border-border-subtle rounded-2xl p-6 bg-bg-base/30 space-y-6">
                        <div className="flex justify-between items-center pb-4 border-b border-border-subtle">
                          <div>
                            <span className="text-xs font-mono font-bold text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full uppercase">Configuring {selectedVehicleId}</span>
                            <h4 className="text-sm font-bold text-text-bright mt-1">Telemetry Sensor Channels</h4>
                          </div>
                          <button onClick={submitFleetAllocations} className="bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1"><Check size={14} /> Save Telemetry</button>
                        </div>
                        <div className="space-y-2">
                          <label className="block text-[10px] uppercase font-bold text-gray-500">Assigned Operator</label>
                          <div className="w-full bg-bg-surface border border-border-subtle rounded-xl px-4 py-3 text-xs text-text-bright">
                            {(() => {
                              const alloc = localFleetAllocations[selectedVehicleId];
                              const officer = profiles?.find((p: any) => p.id === alloc?.profile_id);
                              return officer ? `${officer.full_name} (${officer.department})` : <span className="text-text-muted italic">Unassigned — use Bulk Assign tab</span>;
                            })()}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <label className="block text-[10px] uppercase font-bold text-gray-500">Active Sensor Telemetries</label>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                              { id: 'gps', label: 'GPS Tracking Stream', desc: 'Real-time latitude, longitude, and trip routing.' },
                              { id: 'speed', label: 'Speed Governor Monitor', desc: 'Aggregates speed ticks and triggers alerts on thresholds.' },
                              { id: 'fuel', label: 'Fuel Sensing System', desc: 'Monitors fuel tanks levels, warning logs on drops.' },
                              { id: 'diagnostics', label: 'Engine OBD-II Diagnostics', desc: 'Trouble code codes, water temperatures, and oil meters.' },
                              { id: 'maintenance', label: 'Maintenance Scheduling Alerts', desc: 'Forecast workshop entries based on logged mileage.' }
                            ].map(stream => {
                              const alloc = localFleetAllocations[selectedVehicleId] || { profile_id: null, telemetry_modules: [] };
                              const streams = alloc.telemetry_modules || [];
                              const isChecked = streams.includes(stream.id);
                              return (
                                <div key={stream.id} className="flex items-center gap-3 bg-bg-surface border border-border-subtle p-3 rounded-xl hover:bg-border-subtle/5 transition-colors">
                                  <input type="checkbox" id={`tele-${stream.id}`} checked={isChecked} onChange={e => handleFleetTelemetryToggle(selectedVehicleId, stream.id, e.target.checked)} className="w-4 h-4 rounded border-border-subtle bg-bg-base text-blue-600 focus:ring-blue-500 accent-blue-500 cursor-pointer" />
                                  <label htmlFor={`tele-${stream.id}`} className="cursor-pointer select-none">
                                    <div className="text-xs font-bold text-text-bright flex items-center gap-1"><Cpu size={12} className="text-blue-400" /> {stream.label}</div>
                                    <p className="text-[10px] text-text-muted font-sans mt-0.5">{stream.desc}</p>
                                  </label>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-dashed border-border-subtle rounded-2xl p-16 text-center text-text-muted font-mono text-xs">Select a vehicle plate from the left fleet menu to configure sensor channels.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: DRIVERS ASSIGNMENT */}
        {activeTab === 'drivers' && (
          <div className="space-y-6">
            <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-border-subtle">
                <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-1">Drivers Directory & Operator Linkage</h3>
                <p className="text-xs text-text-muted">Register system drivers, associate them with a supervising operator (trucker), and link them to vehicles.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left whitespace-nowrap">
                  <thead className="bg-bg-sidebar/50 text-[10px] uppercase font-bold text-text-muted tracking-widest border-b border-border-subtle">
                    <tr><th className="p-5">Driver Name</th><th className="p-5">Phone Number</th><th className="p-5">NRC ID</th><th className="p-5">Assigned supervising officer (trucker)</th><th className="p-5">Linked Vehicle</th><th className="p-5 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {loadingDrivers ? (
                      <tr><td colSpan={6} className="p-12 text-center"><Loader2 className="animate-spin inline mr-2 text-text-muted" /> Loading drivers...</td></tr>
                    ) : driversData && driversData.length > 0 ? (
                      driversData.map((drv: any) => {
                        const supervisingOfficer = profiles?.find(p => p.id === drv.assigned_officer_id);
                        return (
                          <tr key={drv.id} className="hover:bg-border-subtle/10 transition-colors">
                            <td className="p-5"><div className="flex items-center gap-3"><span className="font-bold text-text-bright">{drv.full_name}</span></div></td>
                            <td className="p-5 font-mono">{drv.phone || 'N/A'}</td>
                            <td className="p-5 font-mono">{drv.nrc || 'N/A'}</td>
                            <td className="p-5">{supervisingOfficer ? <span className="font-semibold text-blue-400">{supervisingOfficer.full_name} ({supervisingOfficer.department})</span> : <span className="text-text-muted italic">Unlinked</span>}</td>
                            <td className="p-5">{drv.vehicle_id ? <span className="font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">{drv.vehicle_id}</span> : <span className="text-text-muted italic">Unassigned</span>}</td>
                            <td className="p-5 text-right"><div className="flex justify-end gap-2">
                              <button onClick={() => openLinkModal(drv)} title="Link Operator & Vehicle" className="px-3 py-2 text-[10px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-1 cursor-pointer"><LinkIcon size={12} /> Link</button>
                              <button onClick={() => openDriverEditModal(drv)} className="p-2 hover:text-text-bright text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer"><Edit2 size={13} /></button>
                              <button onClick={() => handleDriverDelete(drv.id)} className="p-2 hover:text-red-400 text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer"><Trash2 size={13} /></button>
                            </div></td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan={6} className="p-8 text-center text-text-muted font-mono">No drivers registered in database.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SECURITY CODES & RIGHTS */}
        {activeTab === 'security' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-bg-surface border border-border-subtle p-6 rounded-3xl space-y-6">
                <div className="flex justify-between items-center pb-3 border-b border-border-subtle">
                  <div><h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Security Rights Allocation</h3><p className="text-xs text-text-muted mt-0.5">Allocate operational overrides privileges to security/ops managers.</p></div>
                  <button onClick={submitSecurityRights} className="bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1"><Check size={14} /> Save Security Rights</button>
                </div>
                <div className="overflow-x-auto border border-border-subtle rounded-xl">
                  <table className="w-full text-xs text-left whitespace-nowrap">
                    <thead className="bg-bg-sidebar text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                      <tr><th className="p-4">Staff Member</th><th className="p-4 text-center">Speed Gov.</th><th className="p-4 text-center">Engine Stop</th><th className="p-4 text-center">Remote Lock</th><th className="p-4 text-center">Maint. Release</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {profiles?.filter(p => p.system_role !== 'DRIVER').map((profile: any) => {
                        const rights = localSecurityRights[profile.id] || { speed_override: false, engine_stop: false, remote_lockout: false, maintenance_release: false };
                        return (
                          <tr key={profile.id} className="hover:bg-border-subtle/5">
                            <td className="p-4"><div className="font-bold text-text-bright">{profile.full_name}</div><div className="text-[9px] text-text-muted font-mono">{profile.department} / {profile.system_role}</div></td>
                            {['speed_override', 'engine_stop', 'remote_lockout', 'maintenance_release'].map(rightKey => {
                              const isChecked = (rights as any)[rightKey] || false;
                              return (<td key={rightKey} className="p-4 text-center"><input type="checkbox" checked={isChecked} onChange={e => handleSecurityRightToggle(profile.id, rightKey, e.target.checked)} className="w-4 h-4 rounded border-border-subtle bg-bg-base text-red-600 focus:ring-red-500 accent-red-500 cursor-pointer" /></td>);
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
                  <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-2 flex items-center gap-2"><Key size={16} className="text-[#60A5FA]" /><span>Security Override OTP Generator</span></h3>
                  <p className="text-xs text-text-muted mb-5">Generate temporary single-use bypass codes for drivers requesting override overrides.</p>
                  <form onSubmit={handleGenerateCode} className="space-y-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Override Action Type</label>
                      <select value={generateForm.type} onChange={e => setGenerateForm({ ...generateForm, type: e.target.value })} className="w-full bg-bg-base border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-bright focus:border-blue-500/50 outline-none transition-colors cursor-pointer">
                        <option value="speed_override">Speed Governor Override (Limit Reset)</option>
                        <option value="engine_stop">Remote Engine Shutdown (Cut Off Power)</option>
                        <option value="remote_lockout">Security Remote Door Lockout (Gate release)</option>
                        <option value="maintenance_release">Maintenance Release Clearance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Select Target Vehicle</label>
                      <select required value={generateForm.target_vehicle} onChange={e => setGenerateForm({ ...generateForm, target_vehicle: e.target.value })} className="w-full bg-bg-base border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-bright focus:border-blue-500/50 outline-none transition-colors cursor-pointer font-mono">
                        <option value="" disabled>-- Select Fleet Plate --</option>
                        {vehicles?.map((v: any) => (<option key={v.id} value={v.id}>{v.id} ({v.driver || 'No Driver'})</option>))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Authorizer Staff</label>
                      <select required value={generateForm.authorized_by} onChange={e => setGenerateForm({ ...generateForm, authorized_by: e.target.value })} className="w-full bg-bg-base border border-border-subtle rounded-xl px-4 py-2.5 text-xs text-text-bright focus:border-blue-500/50 outline-none transition-colors cursor-pointer">
                        <option value="" disabled>-- Choose Authorizer --</option>
                        {profiles?.map((p: any) => (<option key={p.id} value={p.id}>{p.full_name} ({p.system_role})</option>))}
                      </select>
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-sans text-xs font-bold py-3 rounded-xl transition-all cursor-pointer flex justify-center items-center gap-1.5"><Key size={14} /> Generate Override Code</button>
                  </form>
                  {generatedCodeResult && (
                    <div className="mt-6 border border-emerald-500/20 bg-emerald-500/[0.02] p-5 rounded-2xl relative overflow-hidden animate-in zoom-in-95 duration-200">
                      <div className="absolute right-3 top-3 text-emerald-500/35"><CheckCircle2 size={40} /></div>
                      <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-1">Generated Access Code</div>
                      <div className="text-2xl font-mono font-black text-text-bright tracking-widest bg-bg-base/70 p-3.5 rounded-xl border border-border-subtle flex items-center justify-between select-all"><span>{generatedCodeResult.code}</span></div>
                      <div className="text-[9px] text-text-muted mt-2 font-mono flex justify-between"><span>Vehicle: {generatedCodeResult.target_vehicle}</span><span>Status: <span className="text-emerald-400 font-bold uppercase">{generatedCodeResult.status}</span></span></div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <div className="flex justify-between items-center pb-4 border-b border-border-subtle mb-4">
                <div><h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider">Security Override Audit Logs</h3><p className="text-xs text-text-muted mt-0.5 font-sans">Full history of security bypass code requests, statuses, and remote locks.</p></div>
                <button onClick={() => refetchConfig()} className="p-2 hover:bg-border-subtle/50 text-text-muted hover:text-text-bright border border-border-subtle rounded-lg cursor-pointer transition-colors" title="Reload Logs"><RefreshCw size={13} /></button>
              </div>
              <div className="overflow-x-auto border border-border-subtle rounded-xl">
                <table className="w-full text-xs text-left whitespace-nowrap">
                  <thead className="bg-bg-sidebar text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                    <tr><th className="p-4">Generated Time</th><th className="p-4">Plate Code</th><th className="p-4">Action Target Type</th><th className="p-4">Override Key</th><th className="p-4">Authorized By</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {configData?.security_codes && configData.security_codes.length > 0 ? (
                      configData.security_codes.map((c: any) => {
                        const authorizer = profiles?.find(p => p.id === c.authorized_by);
                        return (
                          <tr key={c.id} className="hover:bg-border-subtle/5 font-mono">
                            <td className="p-4 text-text-muted text-[10px]">{new Date(c.created_at).toLocaleString()}</td>
                            <td className="p-4 font-bold text-text-bright">{c.target_vehicle}</td>
                            <td className="p-4 uppercase text-[10px] text-text-bright font-bold">{c.type.replace('_', ' ')}</td>
                            <td className="p-4 font-bold tracking-widest text-[#60A5FA]">{c.code}</td>
                            <td className="p-4 text-text-muted font-sans text-xs">{authorizer ? authorizer.full_name : c.authorized_by}</td>
                            <td className="p-4"><span className={cn("px-2 py-0.5 rounded-full text-[9px] border font-bold uppercase", c.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-zinc-500/10 text-text-muted border-zinc-500/20")}>{c.status}</span></td>
                            <td className="p-4 text-right">{c.status === 'ACTIVE' && (<button onClick={() => handleRevokeCode(c.id)} className="text-[9px] hover:text-red-400 text-text-muted bg-bg-base hover:bg-red-500/10 border border-border-subtle hover:border-red-500/20 px-2.5 py-1 rounded-md transition-all cursor-pointer font-sans font-bold flex items-center gap-1 ml-auto"><Ban size={10} /> Revoke Code</button>)}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan={7} className="p-8 text-center text-text-muted font-mono">No security authorization logs captured in registry.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DRIVER TARGETS */}
        {activeTab === 'targets' && (
          <div className="space-y-6">
            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-1">Weekly Driver Targets</h3>
                  <p className="text-xs text-text-muted">Configure 1+1 scoring targets per driver. Base trip = 1 pt, Loaded trip = 1 pt.</p>
                </div>
              </div>
              <div className="overflow-x-auto border border-border-subtle rounded-2xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-bg-sidebar text-[10px] uppercase font-bold text-text-muted tracking-wider border-b border-border-subtle">
                    <tr>
                      <th className="p-4 font-medium">Driver</th>
                      <th className="p-4 font-medium text-center">Min Score</th>
                      <th className="p-4 font-medium text-center">Recommended</th>
                      <th className="p-4 font-medium text-center">Excellent</th>
                      <th className="p-4 font-medium text-center">Loaded Trips/Week</th>
                      <th className="p-4 font-medium text-center">Effective From</th>
                      <th className="p-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {profiles?.filter((p: any) => p.system_role === 'DRIVER' || p.system_role === 'OFFICER').map((profile: any) => {
                      const target = (configData as any)?.driver_targets?.find((t: any) => t.profile_id === profile.id);
                      return (
                        <tr key={profile.id} className="hover:bg-border-subtle/10 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="font-bold text-text-bright">{profile.full_name}</div>
                            </div>
                          </td>
                          <td className="p-4 text-center font-mono">{target?.min_score ?? 2}</td>
                          <td className="p-4 text-center font-mono">{target?.recommended_score ?? 3}</td>
                          <td className="p-4 text-center font-mono">{target?.excellent_score ?? 4}</td>
                          <td className="p-4 text-center font-mono">{target?.weekly_target_loaded_trips ?? 2}</td>
                          <td className="p-4 text-center font-mono text-text-muted text-[10px]">{target ? new Date(target.effective_from).toLocaleDateString() : 'Default'}</td>
                          <td className="p-4 text-right">
                            <button
                              onClick={async () => {
                                const newMin = prompt('Min Score (current: ' + (target?.min_score ?? 2) + '):', String(target?.min_score ?? 2));
                                if (!newMin) return;
                                const newRec = prompt('Recommended Score (current: ' + (target?.recommended_score ?? 3) + '):', String(target?.recommended_score ?? 3));
                                if (!newRec) return;
                                const newExc = prompt('Excellent Score (current: ' + (target?.excellent_score ?? 4) + '):', String(target?.excellent_score ?? 4));
                                if (!newExc) return;
                                const newTrips = prompt('Weekly Loaded Trips Target (current: ' + (target?.weekly_target_loaded_trips ?? 2) + '):', String(target?.weekly_target_loaded_trips ?? 2));
                                if (!newTrips) return;
                                const payload = {
                                  profile_id: profile.id,
                                  min_score: parseInt(newMin),
                                  recommended_score: parseInt(newRec),
                                  excellent_score: parseInt(newExc),
                                  weekly_target_loaded_trips: parseInt(newTrips),
                                  effective_from: new Date().toISOString().split('T')[0],
                                };
                                if (target?.id) {
                                  await supabase.from('driver_targets').update(payload).eq('id', target.id);
                                } else {
                                  await supabase.from('driver_targets').insert(payload);
                                }
                                queryClient.invalidateQueries({ queryKey: ['adminConfig'] });
                                triggerAlert('Targets updated for ' + profile.full_name);
                              }}
                              className="p-2 hover:text-text-bright text-text-muted transition-colors bg-bg-base border border-border-subtle rounded-lg cursor-pointer"
                            >
                              <Edit2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {(!profiles || profiles.filter((p: any) => p.system_role === 'DRIVER' || p.system_role === 'OFFICER').length === 0) && (
                      <tr><td colSpan={7} className="p-8 text-center text-text-muted font-mono">No driver profiles available.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DATABASE MANAGEMENT */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <div className="bg-bg-surface border border-border-subtle p-6 rounded-3xl">
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-2 flex items-center gap-2">
                <HardDrive size={16} className="text-[#60A5FA]" />
                <span>Supabase Database Management</span>
              </h3>
              <p className="text-xs text-text-muted mb-6">Check connection status, create tables, and manage your PostgreSQL database.</p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Connection Check */}
                <div className="bg-bg-base border border-border-subtle rounded-2xl p-5">
                  <h4 className="text-xs font-bold text-text-bright uppercase font-mono tracking-wider mb-2">1. Connection Status</h4>
                  <p className="text-[10px] text-text-muted mb-4">Verify Supabase is reachable from this browser session.</p>
                  <button onClick={handleCheckConnection} className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2">
                    <RefreshCw size={14} /> Test Connection
                  </button>
                  {dbStatus && (
                    <div className={cn("mt-4 p-3 rounded-xl border text-xs font-mono flex items-center gap-2", dbStatus.connected ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border-red-500/20 text-red-400")}>
                      <span className={cn("w-2 h-2 rounded-full", dbStatus.connected ? "bg-emerald-500" : "bg-red-500 animate-pulse")} />
                      {dbStatus.connected ? 'Connected to Supabase' : dbStatus.message}
                    </div>
                  )}
                </div>

                {/* Initialize Schema */}
                <div className="bg-bg-base border border-border-subtle rounded-2xl p-5">
                  <h4 className="text-xs font-bold text-text-bright uppercase font-mono tracking-wider mb-2">2. Initialize Schema</h4>
                  <p className="text-[10px] text-text-muted mb-4">Create all required database tables if they don't exist yet.</p>
                  <button onClick={handleInitializeSchema} disabled={isMigrating} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2">
                    {isMigrating ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {isMigrating ? 'Creating Tables...' : 'Create Tables'}
                  </button>
                </div>

              </div>

              {/* Migration Log */}
              <div className="bg-bg-base border border-border-subtle rounded-2xl">
                <div className="px-5 py-3 border-b border-border-subtle flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-bright uppercase font-mono tracking-wider">Operation Log</h4>
                  <button onClick={() => setMigrationLog([])} className="text-[10px] text-text-muted hover:text-text-bright transition-colors cursor-pointer">Clear</button>
                </div>
                <div className="p-5 max-h-48 overflow-y-auto font-mono text-[10px] space-y-1">
                  {migrationLog.length === 0 ? (
                    <span className="text-text-muted italic">No operations yet. Use the buttons above to start.</span>
                  ) : (
                    migrationLog.map((log, i) => (
                      <div key={i} className={cn(
                        log.includes('FAILED') || log.includes('Error') ? 'text-red-400' :
                        log.includes('success') || log.includes('Connected') ? 'text-emerald-400' :
                        log.includes('WARNING') ? 'text-amber-400' :
                        'text-text-muted'
                      )}>{log}</div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* SQL Instructions */}
            <div className="bg-bg-surface border border-amber-500/20 p-6 rounded-3xl">
              <h3 className="text-sm font-bold text-text-bright uppercase font-mono tracking-wider mb-2 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-400" />
                <span>One-Time SQL Setup (if buttons above fail)</span>
              </h3>
              <p className="text-xs text-text-muted mb-4">
                If the "Create Tables" button shows a "NEED_MIGRATION" error, the Supabase RPC functions haven't been created yet.
                Run the <code className="bg-bg-base px-1.5 py-0.5 rounded text-[#60A5FA]">schema_complete.sql</code> file in your Supabase SQL Editor. This creates all tables and RPC functions.
              </p>
              <details className="group">
                <summary className="text-xs font-bold text-[#60A5FA] cursor-pointer hover:text-blue-400 transition-colors">Click to show SQL migration instructions</summary>
                <div className="mt-4 bg-bg-base border border-border-subtle rounded-xl p-4 text-[10px] font-mono text-text-muted leading-relaxed whitespace-pre-wrap">
                  {`1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Open and run "schema_complete.sql" from the project root
4. This creates all 15 tables + 3 RPC functions
5. After that, the "Create Tables", "Seed Demo Data", and "Reset Data" buttons will work seamlessly from this Admin panel`}
                </div>
              </details>
            </div>
          </div>
        )}

      </div>

      {/* DRIVER MODAL */}
      {isDriverModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">{editingDriver ? 'Edit Driver Attributes' : 'Register New Driver'}</h2>
              <button onClick={() => setIsDriverModalOpen(false)} className="text-gray-400 hover:text-white cursor-pointer"><X size={20} /></button>
            </div>
            <form onSubmit={handleDriverSubmit} className="p-6 space-y-4">
              <div className="space-y-3">
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Driver Full Name</label><input required type="text" value={driverFormData.full_name} onChange={e => setDriverFormData({...driverFormData, full_name: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none" placeholder="e.g. Jelly Mofya" /></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">NRC Number ID</label><input required type="text" value={driverFormData.nrc} onChange={e => setDriverFormData({...driverFormData, nrc: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none font-mono" placeholder="123456/78/9" /></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Phone Contact</label><input required type="text" value={driverFormData.phone} onChange={e => setDriverFormData({...driverFormData, phone: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none font-mono" placeholder="+260 97 XXX XXXX" /></div>
              </div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsDriverModalOpen(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl cursor-pointer text-xs">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl cursor-pointer text-xs">Confirm Registration</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LINK MODAL */}
      {isLinkModalOpen && linkingDriver && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5"><LinkIcon size={16} className="text-blue-400" /> Link Operator & Fleet</h2>
              <button onClick={() => setIsLinkModalOpen(false)} className="text-gray-400 hover:text-white cursor-pointer"><X size={20} /></button>
            </div>
            <form onSubmit={handleDriverSubmit} className="p-6 space-y-4">
              <div className="bg-[#0E0E11] rounded-xl p-4 border border-white/5">
                <p className="text-[10px] text-gray-500 mb-0.5 font-bold uppercase">Linking Driver</p>
                <p className="text-sm font-bold text-white">{linkingDriver.full_name}</p>
                <p className="text-[10px] text-gray-400 font-mono mt-0.5">NRC: {linkingDriver.nrc}</p>
              </div>
              <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Supervising Operator (Trucker)</label><select value={driverFormData.assigned_officer_id} onChange={e => setDriverFormData({...driverFormData, assigned_officer_id: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none cursor-pointer"><option value="">-- Select supervising officer --</option>{profiles?.filter(p => p.system_role === 'OFFICER' || p.system_role === 'MANAGEMENT').map((p: any) => (<option key={p.id} value={p.id}>{p.full_name} ({p.department})</option>))}</select></div>
              <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1.5">Assign Vehicle ID</label><select value={driverFormData.vehicle_id} onChange={e => setDriverFormData({...driverFormData, vehicle_id: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none cursor-pointer font-mono"><option value="">-- Select horse vehicle --</option>{vehicles?.map((v: any) => (<option key={v.id} value={v.id}>{v.id} ({v.driver ? `Current: ${v.driver}` : 'Unassigned'})</option>))}</select></div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsLinkModalOpen(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl cursor-pointer text-xs">Cancel</button>
                <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl cursor-pointer text-xs">Apply Connections</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFILE MODAL */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#18181B] border border-white/10 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase font-mono tracking-wider">{editingProfile ? 'Edit Operations Profile' : 'Provision Operations Profile'}</h2>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-gray-400 hover:text-white transition-colors cursor-pointer"><X size={20} /></button>
            </div>
            <form onSubmit={handleProfileSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2"><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Full Name</label><input required type="text" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="e.g. Daniel Chembe" /></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Department</label><select required value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer"><option value="Trucking">Trucking (Drivers)</option><option value="Dispatch">Dispatch</option><option value="Operations">Operations</option><option value="Management">Management</option><option value="Workshop">Workshop</option></select></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">System Role</label><select required value={formData.system_role} onChange={e => setFormData({...formData, system_role: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer"><option value="OFFICER">Officer</option><option value="MANAGEMENT">Management</option><option value="ADMIN">Admin</option><option value="DRIVER">Driver</option></select></div>
                <div className="col-span-2"><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Contact Email</label><input type="email" value={formData.contact_email} onChange={e => setFormData({...formData, contact_email: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="email@kineticlabs.co" /></div>
                <div className="col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                    {editingProfile ? 'New Password (leave blank to keep current)' : 'Password'}
                  </label>
                  <input 
                    required={!editingProfile} 
                    type="password" 
                    value={formData.password} 
                    onChange={e => setFormData({...formData, password: e.target.value})} 
                    className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" 
                    placeholder={editingProfile ? "••••••••" : "Enter password"} 
                  />
                </div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Contact Phone</label><input type="text" value={formData.contact_phone} onChange={e => setFormData({...formData, contact_phone: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="+260 97 XXX XXXX" /></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Status</label><select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="SUSPENDED">Suspended</option></select></div>
                <div className="col-span-2"><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">NRC Number (Required for Drivers)</label><input type="text" value={formData.nrc} onChange={e => setFormData({...formData, nrc: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors" placeholder="123456/78/9" /></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Gender</label><select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value, avatar_style: ''})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer"><option value="">-- Select --</option><option value="male">Male</option><option value="female">Female</option></select></div>
                <div><label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Avatar Style</label><select value={formData.avatar_style} onChange={e => setFormData({...formData, avatar_style: e.target.value})} className="w-full bg-[#0E0E11] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-blue-500/50 outline-none transition-colors appearance-none cursor-pointer"><option value="">Auto (gender default)</option>{formData.gender === 'female' ? ['adventurer', 'lorelei', 'open-peeps'].map(s => <option key={s} value={s}>{s}</option>) : ['avataaars', 'adventurer', 'micah'].map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="mt-8 flex gap-3">
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition-colors cursor-pointer text-xs">Cancel</button>
                <button type="submit" disabled={saveProfileMutation.isPending} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors flex justify-center items-center gap-2 cursor-pointer text-xs">{saveProfileMutation.isPending && <Loader2 size={16} className="animate-spin" />}{editingProfile ? 'Save Changes' : 'Create Profile'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}
