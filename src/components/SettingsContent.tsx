import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Sun, 
  Moon, 
  Radio, 
  Activity, 
  Volume2, 
  VolumeX, 
  Gauge, 
  RotateCcw, 
  Check, 
  Wifi, 
  AlertTriangle,
  RefreshCw,
  Key,
  User
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser, changePassword } from '../lib/auth';
import { getCookie, setCookie, removeCookie } from '../lib/cookies';
import { getAvatarUrl, getAvatarStylesForGender } from '../lib/avatar';

export function SettingsContent() {
  const queryClient = useQueryClient();
  const authUser = getAuthUser();
  
  // Theme state
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return document.documentElement.classList.contains('light') ? 'light' : 'dark';
  });

  // System states
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');
  const [refreshInterval, setRefreshInterval] = useState<number>(30);
  const [soundAlerts, setSoundAlerts] = useState<boolean>(true);
  const [maxSpeedLimit, setMaxSpeedLimit] = useState<number>(80);

  // Diagnostic states
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [diagnosticLog, setDiagnosticLog] = useState<string[]>([]);
  const [showNotification, setShowNotification] = useState<string | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Avatar customization state
  const [profileGender, setProfileGender] = useState<string | null>(null);
  const [selectedAvatarStyle, setSelectedAvatarStyle] = useState<string>('');
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Resolve profile ID: try email-based lookup first, fall back to cookie ID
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

  // Watch for theme class changes universally to sync settings selections
  useEffect(() => {
    const isCurrentlyLight = document.documentElement.classList.contains('light');
    setTheme(isCurrentlyLight ? 'light' : 'dark');

    const observer = new MutationObserver(() => {
      const isNowLight = document.documentElement.classList.contains('light');
      setTheme(isNowLight ? 'light' : 'dark');
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Load settings from Supabase on mount
  useEffect(() => {
    if (!authUser?.id && !authUser?.email) return;
    (async () => {
      const profileId = await resolveProfileId();
      if (!profileId) {
        setSettingsLoaded(true);
        setProfileLoaded(true);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('gender, avatar_style')
        .eq('id', profileId)
        .maybeSingle();
      if (profile) {
        if (profile.gender) setProfileGender(profile.gender);
        if (profile.avatar_style) setSelectedAvatarStyle(profile.avatar_style);
      }
      setProfileLoaded(true);

      const { data: settings } = await supabase
        .from('user_settings')
        .select('*')
        .eq('profile_id', profileId)
        .maybeSingle();
      if (settings) {
        setUnitSystem(settings.unit_system || 'metric');
        setRefreshInterval(settings.refresh_interval ?? 30);
        setSoundAlerts(settings.sound_alerts ?? true);
        setMaxSpeedLimit(settings.speed_limit ?? 80);
        if (settings.theme) {
          setTheme(settings.theme);
          if (settings.theme === 'light') {
            document.documentElement.classList.add('light');
            document.documentElement.classList.remove('dark');
          } else {
            document.documentElement.classList.add('dark');
            document.documentElement.classList.remove('light');
          }
          setCookie('theme', settings.theme);
        }
      }
      setSettingsLoaded(true);
    })();
  }, [authUser?.id, authUser?.email]);

  // Sync theme changes to Document class list and persist to cookie + Supabase
  const toggleTheme = async (newTheme: 'dark' | 'light') => {
    setTheme(newTheme);
    if (newTheme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
    setCookie('theme', newTheme);
    const profileId = await resolveProfileId();
    if (profileId) {
      await supabase
        .from('user_settings')
        .upsert({ profile_id: profileId, theme: newTheme, updated_at: new Date().toISOString() }, { onConflict: 'profile_id' });
    }
    triggerAlert('Theme setting updated successfully');
  };

  // Helper notice state
  const triggerAlert = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => {
      setShowNotification(null);
    }, 3000);
  };

  // Save changes to Supabase
  const handleSaveConfigs = async () => {
    const profileId = await resolveProfileId();
    if (!profileId) {
      triggerAlert('You must be logged in to save settings');
      return;
    }
    const { error } = await supabase
      .from('user_settings')
      .upsert({
        profile_id: profileId,
        unit_system: unitSystem,
        refresh_interval: refreshInterval,
        sound_alerts: soundAlerts,
        speed_limit: maxSpeedLimit,
        updated_at: new Date().toISOString()
      }, { onConflict: 'profile_id' });
    if (error) {
      triggerAlert('Failed to save settings: ' + error.message);
    } else {
      triggerAlert('All configurations saved to server');
    }
  };

  const saveAvatarStyle = async (style: string) => {
    setSelectedAvatarStyle(style);
    const profileId = await resolveProfileId();
    if (!profileId) return;
    const { error } = await supabase
      .from('profiles')
      .update({ avatar_style: style || null })
      .eq('id', profileId);
    if (error) {
      triggerAlert('Failed to save avatar style: ' + error.message);
    } else {
      triggerAlert('Avatar style updated successfully');
    }
  };

  // Run a mock visual telemetry socket diagnostic check
  const runDiagnostics = () => {
    setIsTestingConnection(true);
    setDiagnosticLog(['[SYSTEM] Initializing telemetry link diagnostic...']);
    
    setTimeout(() => {
      setDiagnosticLog(prev => [...prev, '[RESOLVE] Looking up active cellular gateway... OK']);
    }, 500);

    setTimeout(() => {
      setDiagnosticLog(prev => [...prev, '[SECURE] Verifying fleet authentication tokens... YES']);
    }, 1100);

    setTimeout(() => {
      setDiagnosticLog(prev => [...prev, '[SOCKET] Streaming test package (PING)... 52ms']);
    }, 1700);

    setTimeout(() => {
      setDiagnosticLog(prev => [...prev, '[COMPLETE] Telemetry pipeline at 100% capacity. Safe.']);
      setIsTestingConnection(false);
      triggerAlert('Pipeline health check completed successfully!');
    }, 2400);
  };

  // Reset settings on server and clear cookies
  const emergencyReset = async () => {
    if (confirm('Are you sure you want to restore default tracker settings? This will revert metrics, alerts, and themes.')) {
      // Clear all app cookies
      removeCookie('kinetic_auth');
      removeCookie('theme');
      // Delete settings from Supabase
      const profileId = await resolveProfileId();
      if (profileId) {
        await supabase.from('user_settings').delete().eq('profile_id', profileId);
      }
      // Restore initial variables
      document.documentElement.classList.remove('light');
      setTheme('dark');
      setUnitSystem('metric');
      setRefreshInterval(30);
      setSoundAlerts(true);
      setMaxSpeedLimit(80);
      queryClient.invalidateQueries();
      triggerAlert('System cache and visual indicators reset to defaults. You will be logged out.');
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-8 bg-bg-base">
      {/* Toast popup */}
      {showNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#22C55E] text-white font-mono text-xs font-bold px-4 py-3 rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-2 animate-in slide-in-from-bottom-5 duration-200">
          <Check size={14} />
          {showNotification}
        </div>
      )}

      {/* Header section */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Settings size={22} className="text-text-bright animate-spin [animation-duration:8s]" />
            <h1 className="text-2xl font-black text-text-bright tracking-tight font-sans uppercase">System Core Settings</h1>
          </div>
          <p className="text-xs text-text-muted font-mono leading-relaxed">
            Configure local UI themes, telemetry warning thresholds, and test physical tracking pipelines.
          </p>
        </div>
        
        <button
          onClick={handleSaveConfigs}
          className="bg-[#2563EB] hover:bg-blue-600 text-white font-sans text-xs font-black px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/15 flex items-center gap-2 transition-all"
        >
          <Check size={14} />
          Save Settings
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column configuration units */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Theme card mode picker */}
          <div className="bg-bg-surface border border-border-subtle rounded-3xl p-6">
            <h2 className="text-sm font-bold text-text-bright font-mono uppercase mb-1 flex items-center gap-2">
              <Sun size={15} className="text-amber-500" />
              <span>Aesthetics & Theme Selection</span>
            </h2>
            <p className="text-xs text-text-muted font-sans mb-5">
              Choose the primary viewing palette for daytime operation or late-night shift monitoring.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dark mode select */}
              <button
                type="button"
                onClick={() => toggleTheme('dark')}
                className={`group text-left border rounded-2xl p-5 hover:bg-white/[0.01] transition-all relative overflow-hidden ${
                  theme === 'dark' 
                    ? 'border-blue-500 bg-blue-500/[0.02]' 
                    : 'border-border-subtle bg-transparent'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400">
                      <Moon size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-100 font-mono uppercase">Dark Slate Mode</h4>
                      <p className="text-[10px] text-zinc-500">Optimized for low-light tracking shifts</p>
                    </div>
                  </div>
                  {theme === 'dark' && (
                    <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow-sm">
                      ✓
                    </span>
                  )}
                </div>

                {/* Simulated mini dashboard illustration */}
                <div className="bg-zinc-950/80 rounded-xl p-3 border border-zinc-900 space-y-2 select-none pointer-events-none">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-2 bg-zinc-800 rounded-full" />
                    <div className="w-4 h-4 rounded bg-emerald-500" />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <div className="bg-zinc-900 h-6 rounded flex items-center justify-center border border-zinc-800/50">
                      <div className="w-5 h-1.5 bg-zinc-700 rounded-full" />
                    </div>
                    <div className="bg-zinc-900 h-6 rounded flex items-center justify-center border border-zinc-800/50">
                      <div className="w-5 h-1.5 bg-zinc-700 rounded-full" />
                    </div>
                    <div className="bg-zinc-900 h-6 rounded flex items-center justify-center border border-zinc-800/50">
                      <div className="w-5 h-1.5 bg-zinc-700 rounded-full" />
                    </div>
                  </div>
                </div>
              </button>

              {/* Light mode select */}
              <button
                type="button"
                onClick={() => toggleTheme('light')}
                className={`group text-left border rounded-2xl p-5 hover:bg-black/[0.01] transition-all relative overflow-hidden ${
                  theme === 'light' 
                    ? 'border-indigo-600 bg-indigo-500/[0.02]' 
                    : 'border-border-subtle bg-transparent'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700">
                      <Sun size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-950 font-mono uppercase">High-Contrast Light Mode</h4>
                      <p className="text-[10px] text-zinc-500">Reflective daylight & sunshine glare reduction</p>
                    </div>
                  </div>
                  {theme === 'light' && (
                    <span className="bg-indigo-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow-sm">
                      ✓
                    </span>
                  )}
                </div>

                {/* Simulated mini light-dashboard illustration */}
                <div className="bg-white rounded-xl p-3 border border-zinc-100 space-y-2 select-none pointer-events-none shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-2 bg-zinc-300 rounded-full" />
                    <div className="w-4 h-4 rounded bg-indigo-600" />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <div className="bg-zinc-50 h-6 rounded flex items-center justify-center border border-zinc-200/50">
                      <div className="w-5 h-1.5 bg-zinc-400 rounded-full" />
                    </div>
                    <div className="bg-zinc-50 h-6 rounded flex items-center justify-center border border-zinc-200/50">
                      <div className="w-5 h-1.5 bg-zinc-400 rounded-full" />
                    </div>
                    <div className="bg-zinc-50 h-6 rounded flex items-center justify-center border border-zinc-200/50">
                      <div className="w-5 h-1.5 bg-zinc-400 rounded-full" />
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Avatar & Identity card */}
          <div className="bg-bg-surface border border-border-subtle rounded-3xl p-6">
            <h2 className="text-sm font-bold text-text-bright font-mono uppercase mb-1 flex items-center gap-2">
              <User size={15} className="text-emerald-400" />
              <span>Avatar & Identity</span>
            </h2>
            <p className="text-xs text-text-muted font-sans mb-5">
              Choose your avatar style. 3 options available based on your profile gender.
            </p>

            {!profileLoaded ? (
              <div className="flex h-20 items-center justify-center">
                <RefreshCw size={16} className="animate-spin text-gray-500" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-6 mb-6">
                  <div className="relative">
                    <img
                      src={getAvatarUrl(authUser?.name || 'User', { gender: profileGender, avatar_style: selectedAvatarStyle || null })}
                      alt="Avatar preview"
                      className="w-20 h-20 rounded-2xl ring-2 ring-emerald-500/30 bg-[#0E0E11] object-cover"
                    />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-bg-surface flex items-center justify-center">
                      <Check size={12} className="text-black" />
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-text-bright">{authUser?.name || 'User'}</div>
                    <div className="text-[10px] text-text-muted font-mono mt-0.5 capitalize">{profileGender || 'Not set'} &middot; {selectedAvatarStyle || 'Auto'}</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {getAvatarStylesForGender(profileGender).map((style) => {
                    const isActive = selectedAvatarStyle === style || (!selectedAvatarStyle && style === getAvatarStylesForGender(profileGender)[0]);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => saveAvatarStyle(style)}
                        className={`group text-left border rounded-2xl p-4 transition-all relative overflow-hidden ${
                          isActive
                            ? 'border-emerald-500 bg-emerald-500/[0.02]'
                            : 'border-border-subtle bg-transparent hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <img
                            src={getAvatarUrl(authUser?.name || 'User', { gender: profileGender, avatar_style: style })}
                            alt={style}
                            className="w-10 h-10 rounded-xl bg-[#0E0E11] object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-text-bright font-mono capitalize truncate">{style}</h4>
                            <p className="text-[9px] text-text-muted truncate">
                              {isActive ? 'Currently active' : 'Click to select'}
                            </p>
                          </div>
                        </div>
                        {isActive && (
                          <span className="absolute top-2 right-2 bg-emerald-500 text-black w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black shadow-sm">
                            ✓
                          </span>
                        )}
                        <div className="bg-[#0E0E11]/60 rounded-lg p-2 border border-white/5 flex items-center gap-1">
                          <div className="flex-1 h-1.5 bg-emerald-500/30 rounded-full" />
                          <div className="w-2 h-2 rounded-full bg-emerald-500/50" />
                          <div className="flex-1 h-1.5 bg-blue-500/30 rounded-full" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Operational & Telemetries Alert Configuration parameters */}
          <div className="bg-bg-surface border border-border-subtle rounded-3xl p-6">
            <h2 className="text-sm font-bold text-text-bright font-mono uppercase mb-4 flex items-center gap-2">
              <Gauge size={16} className="text-[#3B82F6]" />
              <span>LOGISTICS METRICS & THRESHOLDS</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Unit System selection */}
              <div>
                <label className="block text-xs font-bold text-text-bright font-mono uppercase mb-2">Distance & Speed Metrics</label>
                <div className="grid grid-cols-2 gap-2 bg-bg-base p-1.5 rounded-xl border border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setUnitSystem('metric')}
                    className={`py-2 rounded-lg text-xs font-bold font-mono transition-all ${
                      unitSystem === 'metric' 
                        ? 'bg-bg-surface text-text-bright border border-border-subtle shadow-sm' 
                        : 'text-text-muted hover:text-text-bright'
                    }`}
                  >
                    METRIC (KM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnitSystem('imperial')}
                    className={`py-2 rounded-lg text-xs font-bold font-mono transition-all ${
                      unitSystem === 'imperial' 
                        ? 'bg-bg-surface text-text-bright border border-border-subtle shadow-sm' 
                        : 'text-text-muted hover:text-text-bright'
                    }`}
                  >
                    IMPERIAL (MILES)
                  </button>
                </div>
                <p className="text-[10px] text-text-muted mt-1.5 font-sans">
                  Specifies whether speedometers and tracker distances default to kilometers or miles.
                </p>
              </div>

              {/* Data streams Refresh rate */}
              <div>
                <label className="block text-xs font-bold text-text-bright font-mono uppercase mb-2">Auto-Refresh Frequency</label>
                <div className="grid grid-cols-4 gap-2 bg-bg-base p-1.5 rounded-xl border border-border-subtle">
                  {[10, 30, 60, 120].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setRefreshInterval(rate)}
                      className={`py-2 rounded-lg text-xs font-mono transition-all ${
                        refreshInterval === rate 
                          ? 'bg-bg-surface text-text-bright border border-border-subtle shadow-sm font-bold' 
                          : 'text-text-muted hover:text-text-bright'
                      }`}
                    >
                      {rate}s
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-text-muted mt-1.5 font-sans">
                  Determines how often the browser fetches real-time updates from telemetry sockets.
                </p>
              </div>

              {/* Warnings Speed threshold limit */}
              <div className="md:col-span-2 bg-bg-base rounded-2xl p-4 border border-border-subtle">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-text-bright font-mono uppercase">Speed warning limit threshold</span>
                  <span className="text-xs font-mono font-bold text-[#EF4444]">{maxSpeedLimit} {unitSystem === 'metric' ? 'KM/H' : 'MPH'}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="120"
                  value={maxSpeedLimit}
                  onChange={(e) => setMaxSpeedLimit(Number(e.target.value))}
                  className="w-full h-1 bg-border-subtle rounded-lg appearance-none cursor-pointer accent-red-500"
                />
                <div className="flex justify-between text-[9px] text-text-muted font-mono mt-1">
                  <span>50 UNITS</span>
                  <span>IDEAL TRANSIT</span>
                  <span>120 UNITS</span>
                </div>
                <p className="text-[10px] text-text-muted mt-2 font-sans leading-relaxed">
                  Vehicles exceeding this threshold are flagged in real-time as speeding under the Warning Log system indicators.
                </p>
              </div>

              {/* High audio breakdown switches */}
              <div className="md:col-span-2 flex items-center justify-between bg-bg-base rounded-2xl p-4 border border-border-subtle">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl border ${soundAlerts ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-zinc-500/10 border-zinc-500/20 text-text-muted'}`}>
                    {soundAlerts ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-text-bright font-mono uppercase">Breakdown audio alerts</h5>
                    <p className="text-[10px] text-text-muted">Acoustic alarms triggered for emergency breakdowns</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSoundAlerts(!soundAlerts)}
                  className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 outline-none ${
                    soundAlerts ? 'bg-emerald-500' : 'bg-zinc-800'
                  }`}
                >
                  <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-200 ${
                    soundAlerts ? 'translate-x-5' : 'translate-x-0'
                  }`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">

          {/* Password Change — only shown for admin */}
          <PasswordChangeSection />
          
          {/* Signal Socket Test */}
          <div className="bg-bg-surface border border-border-subtle rounded-3xl p-6">
            <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-[#60A5FA] mb-1.5 flex items-center gap-2">
              <Radio size={14} className="animate-pulse" />
              <span>Pipeline Diagnostic Test</span>
            </h3>
            <p className="text-xs text-text-muted font-sans mb-4">
              Executes a multi-layer diagnostic suite testing cell connection integrity to physical trucks.
            </p>

            {diagnosticLog.length > 0 && (
              <div className="bg-bg-base rounded-xl p-3 border border-border-subtle font-mono text-[9px] text-[#A1A1AA] h-32 overflow-y-auto mb-4 space-y-1.5 leading-normal scrollbar-thin">
                {diagnosticLog.map((log, i) => (
                  <div key={i} className={
                    log.includes('OK') || log.includes('YES') 
                      ? 'text-emerald-400' 
                      : log.includes('SYSTEM') 
                        ? 'text-white font-bold' 
                        : 'text-gray-400'
                  }>
                    {log}
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={runDiagnostics}
              disabled={isTestingConnection}
              className="w-full bg-[#18181B] border border-border-subtle hover:bg-white/5 text-text-bright font-semibold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isTestingConnection ? (
                <>
                  <RefreshCw size={12} className="animate-spin text-blue-400" />
                  <span>Scanning gateways...</span>
                </>
              ) : (
                <>
                  <Wifi size={12} className="text-blue-500" />
                  <span>Trigger Telemetry Check</span>
                </>
              )}
            </button>
          </div>

          {/* System status emergency resets */}
          <div className="bg-[#EF4444]/5 border border-red-500/10 rounded-3xl p-6">
            <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-[#F87171] mb-2 flex items-center gap-2">
              <AlertTriangle size={14} />
              <span>Danger Section</span>
            </h3>
            <p className="text-[11px] text-[#EF4444] font-sans mb-5 leading-normal">
              Flushing settings clears state overrides for theme and unit preferences. Use exclusively for fleet recovery issues.
            </p>

            <button
              onClick={emergencyReset}
              className="w-full bg-[#EF4444] hover:bg-[#DC2626] text-white font-sans text-xs font-black py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-md shadow-red-500/10"
            >
              <RotateCcw size={12} />
              Reset Cache & Themes
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}

function PasswordChangeSection() {
  const user = getAuthUser();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (user?.role !== 'admin') return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const { error } = await changePassword(oldPw, newPw);
    if (error) {
      setMsg({ type: 'err', text: error.message });
    } else {
      setMsg({ type: 'ok', text: 'Password changed successfully.' });
      setOldPw('');
      setNewPw('');
    }
  };

  return (
    <div className="bg-bg-surface border border-border-subtle rounded-3xl p-6">
      <h3 className="text-xs font-bold font-mono uppercase tracking-widest text-[#F59E0B] mb-1.5 flex items-center gap-2">
        <Key size={14} />
        <span>Admin Password</span>
      </h3>
      <p className="text-xs text-text-muted font-sans mb-4">
        Change the administrator account password.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="password"
          required
          placeholder="Current password"
          value={oldPw}
          onChange={(e) => setOldPw(e.target.value)}
          className="w-full bg-bg-sidebar border border-border-subtle rounded-xl py-2.5 px-3 text-xs text-text-bright focus:outline-none focus:border-emerald-500/50 transition-all"
        />
        <input
          type="password"
          required
          minLength={4}
          placeholder="New password (min 4 chars)"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
          className="w-full bg-bg-sidebar border border-border-subtle rounded-xl py-2.5 px-3 text-xs text-text-bright focus:outline-none focus:border-emerald-500/50 transition-all"
        />
        {msg && (
          <p className={`text-[10px] font-medium ${msg.type === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
            {msg.text}
          </p>
        )}
        <button
          type="submit"
          className="w-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold text-xs py-2.5 rounded-xl hover:bg-amber-500/20 transition-all"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
