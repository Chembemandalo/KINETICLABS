import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { getAuthUser } from '../lib/auth';
import { Loader2, Search, Plus, MapPin, MessageSquare, Clock, Truck, X, Route, Calendar, ChevronDown, Save, Check, FileText, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { clsx } from 'clsx';
import { generateReport } from '../lib/reportGenerator';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
   return twMerge(clsx(inputs));
}

const locationOptions = [
   "Kafue Junction",
   "Monze",
   "Lusaka Bypass",
   "Mazabuka Junction",
   "Mazabuka",
   "Ndegeza",
   "Chikankanta",
   "Maamba Mine",
   "Urea Plant",
   "Marcopolo",
   "Mazabuka Hub",
   "Central Workshop",
   "Bypass KM 45",
   "Chikwe",
   "Mwemba",
   "Pemba",
   "Choma",
   "Chilanga",
   "ZAF",
   "Bakoka",
   "Standby",
   "YARD",
   "KAFUE",
   "LUSAKA",
   "MAZABUKA",
   "NDEGEZA",
   "CHIKWE",
   "MWEMBA",
   "PEMBA",
   "CHOMA",
   "CHILANGA",
   "WORKSHOP",
   "MINE",
   "BAKOKA",
   "STANDBY"
];

const offloadOptions = [
   "LOADED FROM TAINYU",
   "LOADED FROM BOFFAR",
   "LOADED FROM BLOCK TECH",
   "LOADED FROM MMI",
   "LOADED FROM SINOMA",
   "GOING EMPTY SOUTH VALE",
   "GOING EMPTY GLOBAL CORE"
];

const commentOptions = [
   "TRUCK CURRENTLY IN KAFUE",
   "TRUCK CURRENTLY IN MONZE",
   "TRUCK CURRENTLY IN LUSAKA",
   "TRUCK CURRENTLY IN MAZABUKA",
   "TRUCK CURRENTLY IN NDEGEZA",
   "CHIKANKANTA BYPASS",
   "OFFLOADED AT UREA PLANT",
   "OFFLOADED AT MARCOPOLO",
   "OFFLOADED AT MAZABUKA HUB",
   "SERVICE WAS DUE",
   "ENGINE NOISE UNDER INVESTIGATION",
   "TIRES & SPRING REPLACEMENT",
   "WAITING ON SPARE PARTS",
   "CLUTCH PLATE FAILURE",
   "FAN BELT SNAPPED",
   "RUNNING ON SCHEDULE"
];

const getEtaOptions = () => {
   const pad = (n: number) => n.toString().padStart(2, '0');
   const options = [];
   const times = ["08:00", "12:00", "14:00", "18:00", "22:00"];

   for (let d = 0; d < 5; d++) {
      const temp = new Date();
      temp.setDate(temp.getDate() + d);
      const dateStr = `${pad(temp.getDate())}/${pad(temp.getMonth() + 1)}/${temp.getFullYear().toString().slice(-2)}`;
      for (const t of times) {
         options.push(`${dateStr} ${t}`);
      }
   }
   options.push("Delayed");
   options.push("In Transit");
   return options;
};

const getSimpleEtaOptions = () => {
   const pad = (n: number) => n.toString().padStart(2, '0');
   const options = [];
   for (let d = 0; d < 3; d++) {
      const temp = new Date();
      temp.setDate(temp.getDate() + d);
      options.push(`${pad(temp.getDate())}/${pad(temp.getMonth() + 1)}/${temp.getFullYear().toString().slice(-2)}`);
   }
   options.push("Delayed");
   options.push("In Transit");
   return options;
};

const statusOptions = [
   "Enroute to Yard",
   "Enroute to Mine",
   "Loaded",
   "In the Yard",
   "Breakdown",
   "Workshop",
   "Out of Fuel",
   "Others"
];

const statusStyles: Record<string, { tableClass: string, badgeClass: string, titleClass: string }> = {
   "Enroute to Yard": {
      tableClass: "border-[#2563EB] bg-[#2563EB]/5",
      badgeClass: "text-[#60A5FA] border-[#2563EB] bg-[#2563EB]/20",
      titleClass: "text-white bg-[#2563EB]"
   },
   "Enroute to Mine": {
      tableClass: "border-[#16A34A] bg-[#16A34A]/5",
      badgeClass: "text-[#4ADE80] border-[#16A34A] bg-[#16A34A]/20",
      titleClass: "text-white bg-[#16A34A]"
   },
   "Loaded": {
      tableClass: "border-[#0D9488] bg-[#0D9488]/5",
      badgeClass: "text-[#2DD4BF] border-[#0D9488] bg-[#0D9488]/20",
      titleClass: "text-white bg-[#0D9488]"
   },
   "Offloaded": {
      tableClass: "border-[#0D9488] bg-[#0D9488]/5",
      badgeClass: "text-[#2DD4BF] border-[#0D9488] bg-[#0D9488]/20",
      titleClass: "text-white bg-[#0D9488]"
   },
   "Breakdown": {
      tableClass: "border-[#DC2626] bg-[#DC2626]/5",
      badgeClass: "text-[#F87171] border-[#DC2626] bg-[#DC2626]/20",
      titleClass: "text-white bg-[#DC2626]"
   },
   "Workshop": {
      tableClass: "border-[#D97706] bg-[#D97706]/5",
      badgeClass: "text-[#FBBF24] border-[#D97706] bg-[#D97706]/20",
      titleClass: "text-white bg-[#D97706]"
   },
   "Out of Fuel": {
      tableClass: "border-[#EAB308] bg-[#EAB308]/5",
      badgeClass: "text-[#FDE047] border-[#EAB308] bg-[#EAB308]/20",
      titleClass: "text-white bg-[#EAB308]"
   },
   "In the Yard": {
      tableClass: "border-[#4338CA] bg-[#4338CA]/5",
      badgeClass: "text-[#818CF8] border-[#4338CA] bg-[#4338CA]/20",
      titleClass: "text-white bg-[#4338CA]"
   },
   "Others": {
      tableClass: "border-[#baa2ae] bg-[#baa2ae]/5",
      badgeClass: "text-[#d4c4cc] border-[#baa2ae] bg-[#baa2ae]/20",
      titleClass: "text-white bg-[#baa2ae]"
   }
};

const getStatusColor = (status: string) => statusStyles[status]?.badgeClass || "text-text-muted border-border-subtle bg-border-subtle/50";

export function TrackingContent() {
   const queryClient = useQueryClient();
   const authUser = getAuthUser();
   const [searchQuery, setSearchQuery] = useState('');
   const [isMyFleetOpen, setIsMyFleetOpen] = useState(false);
   const [fleetSearchQuery, setFleetSearchQuery] = useState('');
   const [activeFleetId, setActiveFleetId] = useState<string | null>(null);
   const [filterTripDate, setFilterTripDate] = useState('');

   // Hourly Update Spreadsheet states
   const [isHourlyUpdateOpen, setIsHourlyUpdateOpen] = useState(false);
   const [hourlySearchQuery, setHourlySearchQuery] = useState('');
   const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-GB'));
   const [saving, setSaving] = useState(false);
   const [historicalAlert, setHistoricalAlert] = useState<string | null>(null);
   const [locationEditBuffer, setLocationEditBuffer] = useState<Record<string, string>>({});
   const [editingCustomLoc, setEditingCustomLoc] = useState<Set<string>>(new Set());
   const [isSavingReport, setIsSavingReport] = useState(false);
   const [reportSavedSuccess, setReportSavedSuccess] = useState(false);
   const [isSidebarOpen, setIsSidebarOpen] = useState(true);


   const todayStr = new Date().toLocaleDateString('en-GB');
   const isEditable = selectedDate === todayStr;

   const toInputDate = (displayDate: string) => {
      if (!displayDate) return '';
      const [d, m, y] = displayDate.split('/');
      return `${y}-${m}-${d}`;
   };
   const fromInputDate = (inputDate: string) => {
      if (!inputDate) return '';
      const [y, m, d] = inputDate.split('-');
      return `${d}/${m}/${y}`;
   };

   // Modal State
   const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
   const [selectedVehicle, setSelectedVehicle] = useState<any>(null);

   const [formData, setFormData] = useState({
      location: '',
      status: '',
      comment: '',
      offload_location: ''
   });

   const { data: logs, isLoading: loadingLogs } = useQuery({
      queryKey: ['trackingLogs'],
      queryFn: async () => {
         const { data, error } = await supabase
            .from('tracking_logs')
            .select('*')
            .order('timestamp', { ascending: false })
            .limit(50);
         if (error) throw error;
         return data?.map((item: any) => ({
            ...item,
            vehicleId: item.vehicle_id || item.vehicleId
         })) || [];
      },
      refetchInterval: 30000
   });

   // Query vehicles assigned to the current user via drivers table
   const { data: assignedVehicles, isLoading: loadingAssigned } = useQuery({
      queryKey: ['assignedVehicles', authUser?.id],
      queryFn: async () => {
         if (!authUser?.id) return [];
         const { data: drivers } = await supabase
            .from('drivers')
            .select('vehicle_id, full_name, nrc, phone')
            .eq('assigned_officer_id', authUser.id);
         const vehicleIds = drivers?.map((d: any) => d.vehicle_id).filter(Boolean) || [];
         if (vehicleIds.length === 0) return [];
         const { data: vehicles } = await supabase
            .from('vehicles')
            .select('*')
            .in('id', vehicleIds)
            .order('id');
         return vehicles?.map((v: any) => ({
            ...v,
            driverRecord: drivers?.find((d: any) => d.vehicle_id === v.id)
         })) || [];
      },
      enabled: !!authUser?.id,
      refetchInterval: 30000
   });

   const { data: hourlyTrackingRows } = useQuery({
      queryKey: ['hourlyTracking', selectedDate],
      queryFn: async () => {
         if (!assignedVehicles?.length) return [];
         const ids = assignedVehicles.map((v: any) => v.id);
         const { data } = await supabase
            .from('hourly_tracking')
            .select('*')
            .eq('date', selectedDate)
            .in('fleet_no', ids);
         return data || [];
      },
      enabled: !!assignedVehicles?.length,
      refetchInterval: 30000
   });

   const { data: realTrips, isLoading: loadingRealTrips } = useQuery({
      queryKey: ['realTripsData', activeFleetId],
      queryFn: async () => {
         if (!activeFleetId) return [];
         const { data, error } = await supabase
            .from('trips')
            .select('*')
            .eq('vehicle_id', activeFleetId)
            .order('timestamp', { ascending: false });
         if (error) throw error;
         return data || [];
      },
      enabled: !!activeFleetId && isMyFleetOpen,
      refetchInterval: 30000
   });

   // Merge hourly tracking data into vehicles to create live records
   function currentHourValue(obj: Record<string, string> | null | undefined): string {
      if (!obj) return '';
      let latestVal = '';
      let maxMinutes = -1;

      for (const [key, value] of Object.entries(obj)) {
         if (!value || typeof value !== 'string' || !value.trim()) continue;
         const parts = key.split(':');
         if (parts.length !== 2) continue;
         const [h, m] = parts.map(Number);
         if (isNaN(h) || isNaN(m)) continue;

         const keyMinutes = h * 60 + m;
         if (keyMinutes > maxMinutes) {
            maxMinutes = keyMinutes;
            latestVal = value;
         }
      }
      return latestVal;
   }

   const liveVehicles = useMemo(() => {
      if (!hourlyTrackingRows || !assignedVehicles) return [];
      const hourlyByFleet = new Map<string, any>();
      for (const row of hourlyTrackingRows) {
         hourlyByFleet.set(row.fleet_no, row);
      }
      return assignedVehicles.map((v: any) => {
         const hourly = hourlyByFleet.get(v.id);
         const liveStatus = currentHourValue(hourly?.hourly_statuses) || hourly?.status || 'Enroute to Mine';
         const liveLocation = currentHourValue(hourly?.hours) || '';
         const liveComment = hourly?.remark || '';
         return { ...v, liveStatus, liveLocation, liveComment };
      });
   }, [hourlyTrackingRows, assignedVehicles]);

   const createTripRecord = async (vehicleId: string, driverName: string, location: string | null, offloadLocation: string | null, comment: string | null) => {
      try {
         const { data: noms } = await supabase
            .from('nominations')
            .select('*')
            .eq('vehicle_id', vehicleId)
            .eq('status', 'APPROVED')
            .order('created_at', { ascending: false })
            .limit(1);

         let route = `${location || 'Yard'} to ${offloadLocation || 'Destination'}`;
         let materials = 'General Cargo';
         let description = 'Direct Loaded update';

         if (noms && noms.length > 0) {
            const nom = noms[0];
            route = `${nom.loading_point || location || 'Yard'} to ${nom.destination || offloadLocation || 'Destination'}`;
            materials = nom.cargo || 'General Cargo';
            description = `Customer: ${nom.customer || 'N/A'}, Tonnage: ${nom.tonnage || 'N/A'}`;
         }

         await supabase.from('trips').insert([{
            vehicle_id: vehicleId,
            driver_name: driverName || 'N/A',
            route,
            materials,
            status: 'ACTIVE',
            description,
            is_loaded_trip: true,
            is_empty_trip: false,
            timestamp: new Date().toISOString()
         }]);
      } catch (e) {
         console.error("Error creating trip record:", e);
      }
   };

   // Upsert hourly_tracking when a cell is changed in the hourly modal
   const updateHourlyMutation = useMutation({
      mutationFn: async ({ fleetNo, hour, value, status, remark, driverName }: any) => {
         const { error } = await supabase.rpc('update_hourly_cell', {
            p_fleet_no: fleetNo,
            p_date: selectedDate,
            p_hour: hour ?? null,
            p_location: value ?? null,
            p_status: status ?? null,
            p_remark: remark ?? null,
            p_trainer: authUser?.name || '',
            p_driver: driverName || '',
         });
         if (error) throw error;

         if (value || status || remark) {
            const updateData: any = {};
            if (value) updateData.location = value;
            if (status) updateData.status = status;
            if (remark) updateData.comment = remark;
            if (Object.keys(updateData).length > 0) {
               await supabase.from('vehicles').update(updateData).eq('id', fleetNo);
            }
            if (status === 'Loaded') {
               await createTripRecord(fleetNo, driverName, value, null, remark);
            }
         }

         if (value || status) {
            await supabase.from('tracking_logs').insert([{
               vehicle_id: fleetNo,
               driver: driverName || 'N/A',
               location: value || 'Transit',
               status: status || 'Enroute',
               comment: remark || `Hourly update (${hour || 'N/A'})`,
               timestamp: new Date().toISOString()
            }]);
         }
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ['assignedVehicles'] });
         queryClient.invalidateQueries({ queryKey: ['hourlyTracking', selectedDate] });
         queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
      },
      onError: (err: any) => {
         setHistoricalAlert(err?.message || 'Save failed');
         setTimeout(() => setHistoricalAlert(null), 4000);
      }
   });

   const updateMutation = useMutation({
      mutationFn: async (newLog: any) => {
         const { error: vehErr } = await supabase.from('vehicles').update({
            location: newLog.location,
            status: newLog.status,
            comment: newLog.comment,
            offload_location: newLog.offload_location
         }).eq('id', newLog.vehicleId);
         if (vehErr) throw vehErr;

         if (newLog.status === 'Loaded') {
            await createTripRecord(newLog.vehicleId, newLog.driver, newLog.location, newLog.offload_location, newLog.comment);
         }

         const currentHourKey = `${new Date().getHours()}:00`;
         await supabase.rpc('update_hourly_cell', {
            p_fleet_no: newLog.vehicleId,
            p_date: selectedDate,
            p_hour: currentHourKey,
            p_location: newLog.location || null,
            p_status: newLog.status || null,
            p_remark: newLog.comment || null,
            p_trainer: authUser?.name || '',
            p_driver: newLog.driver || ''
         });

         const { error: logErr } = await supabase.from('tracking_logs').insert([{
            vehicle_id: newLog.vehicleId,
            driver: newLog.driver || 'N/A',
            location: newLog.location || 'N/A',
            status: newLog.status || 'Updated',
            comment: newLog.comment || 'None',
            timestamp: new Date().toISOString()
         }]);
         if (logErr) throw logErr;
         return true;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
         queryClient.invalidateQueries({ queryKey: ['assignedVehicles'] });
         queryClient.invalidateQueries({ queryKey: ['hourlyTracking', selectedDate] });
         setIsUpdateModalOpen(false);
         setSelectedVehicle(null);
      }
   });

   const inlineUpdateMutation = useMutation({
      mutationFn: async ({ id, data, vehicle, property, value }: any) => {
         const { error } = await supabase.from('vehicles').update(data).eq('id', id);
         if (error) throw error;

         if (property === 'location' || property === 'status' || property === 'offload_location' || property === 'comment' || property === 'last_maintenance') {
            const currentHourKey = `${new Date().getHours()}:00`;
            const newLoc = property === 'location' ? value : (vehicle?.liveLocation || vehicle?.location || null);
            const newStat = property === 'status' ? value : (vehicle?.liveStatus || vehicle?.status || null);
            
            let newRem = vehicle?.liveComment || vehicle?.comment || null;
            if (property === 'comment') {
               newRem = value;
            } else if (property === 'offload_location') {
               if (vehicle?.liveStatus === 'Out of Fuel' || vehicle?.status === 'Out of Fuel') {
                  newRem = `Fuel requested: ${value}`;
               }
            } else if (property === 'last_maintenance') {
               newRem = `Fee: ${value}`;
            }

            await supabase.rpc('update_hourly_cell', {
               p_fleet_no: id,
               p_date: selectedDate,
               p_hour: currentHourKey,
               p_location: newLoc,
               p_status: newStat,
               p_remark: newRem,
               p_trainer: authUser?.name || '',
               p_driver: vehicle?.driver || vehicle?.driverRecord?.full_name || ''
            });

            await supabase.from('tracking_logs').insert([{
               vehicle_id: id,
               driver: vehicle?.driver || vehicle?.driverRecord?.full_name || 'N/A',
               location: newLoc || 'N/A',
               status: newStat || 'Updated',
               comment: newRem || 'None',
               timestamp: new Date().toISOString()
            }]);

            if (newStat === 'Loaded') {
               await createTripRecord(
                  id,
                  vehicle?.driver || vehicle?.driverRecord?.full_name || 'N/A',
                  newLoc,
                  property === 'offload_location' ? value : (vehicle?.offload_location || null),
                  newRem
               );
            }
         }
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ['assignedVehicles'] });
         queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
         queryClient.invalidateQueries({ queryKey: ['hourlyTracking', selectedDate] });
      }
   });

   const handleInlineChange = (id: string, property: string, value: string) => {
      if (!isEditable) {
         alert("Historical tracking data is view-only. Switch to Today's date to edit.");
         return;
      }
      const vehicle = assignedVehicles?.find((v: any) => v.id === id);
      inlineUpdateMutation.mutate({ id, data: { [property]: value }, vehicle, property, value } as any);
   };

    const nominateFromTrackingMutation = useMutation({
       mutationFn: async (vehicle: any) => {
          const { error: nomError } = await supabase.from('nominations').insert([{
             vehicle_id: vehicle.id,
             driver_name: vehicle.driver || "N/A",
             horse_no: vehicle.horse || "N/A",
             trailer_no: vehicle.trailer || "N/A",
             contact: vehicle.driverRecord?.phone || vehicle.driver_phone || "N/A",
             status: 'PENDING',
             created_by: authUser?.id || null
          }]);
          if (nomError) throw nomError;

          // Update vehicle status to "Loading"
          const { error: vError } = await supabase
             .from('vehicles')
             .update({
                status: 'Loading',
                comment: 'Flagged for nomination'
             })
             .eq('id', vehicle.id);
          if (vError) throw vError;

          // Update hourly tracking to "Loading"
          const currentHourKey = `${new Date().getHours()}:00`;
          await supabase.rpc('update_hourly_cell', {
             p_fleet_no: vehicle.id,
             p_date: selectedDate,
             p_hour: currentHourKey,
             p_location: vehicle.liveLocation || vehicle.location || null,
             p_status: 'Loading',
             p_remark: 'Flagged for nomination',
             p_trainer: authUser?.name || '',
             p_driver: vehicle.driver || vehicle.driverRecord?.full_name || ''
          });

          // Insert log entry
          await supabase.from('tracking_logs').insert([{
             vehicle_id: vehicle.id,
             driver: vehicle.driver || vehicle.driverRecord?.full_name || 'N/A',
             location: vehicle.liveLocation || vehicle.location || 'N/A',
             status: 'Loading',
             comment: 'Flagged for nomination',
             timestamp: new Date().toISOString()
          }]);
 
          const { error: notifError } = await supabase.from('notifications').insert([{
             title: 'Truck Ready for Nomination',
             message: `Truck ${vehicle.id} (${vehicle.driver || 'No Driver'}) has been flagged for nomination from the tracking board.`,
             type: 'NOMINATION',
             target_department: 'Operations',
             read: false
          }]);
          if (notifError) throw notifError;
       },
       onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['nominationsData'] });
          queryClient.invalidateQueries({ queryKey: ['assignedVehicles'] });
          queryClient.invalidateQueries({ queryKey: ['hourlyTracking', selectedDate] });
          queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
          queryClient.invalidateQueries({ queryKey: ['notificationsData'] });
       },
       onError: (err: any) => {
          alert(`Error: ${err.message}`);
       }
    });

   const handleUpdate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedVehicle) return;

      let finalComment = formData.comment;
 
      updateMutation.mutate({
         vehicleId: selectedVehicle.id,
         driver: selectedVehicle.driver,
         location: formData.location,
         status: formData.status,
         comment: finalComment,
         offload_location: (formData.status === 'Loaded' || formData.status === 'Offloaded') ? formData.offload_location : ''
      });
   };

   const openUpdateModal = (vehicle: any = null) => {
      if (!isEditable) {
         alert("Historical tracking data is view-only. Switch to Today's date to edit.");
         return;
      }
      if (vehicle) {
         setSelectedVehicle(vehicle);
         setFormData({
            location: '',
            status: vehicle.status || 'Enroute to Mine',
            comment: '',
            offload_location: ''
         });
      } else {
         setSelectedVehicle(null);
         setFormData({ location: '', status: '', comment: '', offload_location: '' });
      }
      setIsUpdateModalOpen(true);
   };

   const filteredVehicles = liveVehicles?.filter((v: any) => {
      if (searchQuery && !v.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (!v.liveLocation || !v.liveLocation.trim()) return false;
      return true;
   }) || [];

   const groupedVehicles = statusOptions.map((status) => ({
      status: status.toUpperCase(),
      originalStatus: status,
      vehicles: filteredVehicles.filter((v: any) => v.liveStatus === status)
   })).filter(g => g.vehicles.length > 0);

    const stats = {
       toYard: filteredVehicles.filter((v: any) => v.liveStatus === 'Enroute to Yard').length,
       toMine: filteredVehicles.filter((v: any) => v.liveStatus === 'Enroute to Mine').length,
       inYard: filteredVehicles.filter((v: any) => v.liveStatus === 'In the Yard').length,
       breakdowns: filteredVehicles.filter((v: any) => v.liveStatus === 'Breakdown').length,
       workshop: filteredVehicles.filter((v: any) => v.liveStatus === 'Workshop').length,
       outOfFuel: filteredVehicles.filter((v: any) => v.liveStatus === 'Out of Fuel').length,
       others: filteredVehicles.filter((v: any) => v.liveStatus === 'Others').length,
       total: filteredVehicles.length
    };

   const handleSaveLiveFleetReport = async () => {
      try {
         setIsSavingReport(true);
         const periodStr = new Date().toISOString().split('T')[0];
         const reportData = {
            isLiveFleet: true,
            reportTitle: 'Live Fleet Status Board Snapshot',
            generatedAt: new Date().toISOString(),
            stats,
            groups: groupedVehicles.map(g => ({
               status: g.status,
               originalStatus: g.originalStatus,
               count: g.vehicles.length,
               vehicles: g.vehicles.map((v: any) => ({
                  id: v.id,
                  driver: v.driver || v.driverRecord?.full_name || 'Unknown',
                  location: v.liveLocation || v.location || '—',
                  eta: v.eta || 'N/A',
                  offloadPoint: v.offload_location || 'None',
                  comment: v.liveComment || v.comment || '—'
               }))
            }))
         };

         let { error } = await supabase.from('reports').insert({
            report_type: 'live_fleet',
            period_start: periodStr,
            period_end: periodStr,
            status: 'ACTIVE',
            data: reportData
         });

         // If database constraint valid_report_type has not been updated in Supabase yet, automatically fallback to saving under allowed 'trucking' type with isLiveFleet flag
         if (error && (error.code === '23514' || error.message?.includes('valid_report_type') || error.message?.includes('check constraint'))) {
            const { error: fallbackError } = await supabase.from('reports').insert({
               report_type: 'trucking',
               period_start: periodStr,
               period_end: periodStr,
               status: 'ACTIVE',
               data: reportData
            });
            error = fallbackError;
         }

         if (error) throw error;
         setReportSavedSuccess(true);
         setTimeout(() => setReportSavedSuccess(false), 3000);
      } catch (err: any) {
         console.error('Failed to save report:', err);
         alert('Failed to save Live Fleet report: ' + (err?.message || 'Unknown error'));
      } finally {
         setIsSavingReport(false);
      }
   };

   return (
      <main className="flex-1 flex flex-col h-full bg-[#0E0E11] text-gray-300 overflow-hidden relative">
         <header className="px-6 py-5 border-b border-white/5 space-y-4 shrink-0">
            <div className="flex items-center justify-between">
               <div className="flex items-center text-sm font-medium text-gray-500">
                  <span>Kinetic Labs</span>
                  <span className="mx-2">/</span>
                  <span className="text-white mr-4">LIVE FLEET STATUS BOARD</span>
                  <button
                     onClick={handleSaveLiveFleetReport}
                     disabled={isSavingReport}
                     className="bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/30 hover:bg-[#10B981]/30 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
                  >
                     {isSavingReport ? <Loader2 size={14} className="animate-spin" /> : reportSavedSuccess ? <Check size={14} /> : <Save size={14} />}
                     {isSavingReport ? 'Saving...' : reportSavedSuccess ? 'Report Saved to Reports!' : 'Save Report'}
                  </button>
               </div>

               <div className="flex gap-4">
                  <button
                     onClick={() => setIsMyFleetOpen(true)}
                     className="bg-[#18181B] text-white border border-white/10 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-white/5 hover:border-white/20 transition-all"
                  >
                     <Truck size={16} /> My Fleet
                  </button>
                  <button
                     onClick={() => openUpdateModal()}
                     className="bg-white text-black px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                     <Plus size={16} /> New Movement Update
                  </button>
                  <button
                     onClick={() => setIsHourlyUpdateOpen(true)}
                     className="bg-[#3B82F6] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-[#2563EB] transition-colors whitespace-nowrap"
                  >
                     <Clock size={16} /> Hourly Updates
                  </button>
                  <div className="relative flex items-center w-[200px]">
                     <Search size={14} className="absolute left-3 text-gray-400" />
                     <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search Fleet (e.g. H60)"
                        className="w-full bg-[#18181B] border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:border-white/30 outline-none"
                     />
                  </div>
                  <div className="flex items-center gap-2">
                     {!isEditable && (
                        <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-3 py-1.5 rounded-xl text-xs font-mono font-bold">
                           <span>HISTORICAL VIEW-ONLY</span>
                           <button
                              onClick={() => setSelectedDate(todayStr)}
                              className="underline hover:text-yellow-200 text-[11px] cursor-pointer"
                           >
                              Reset to Today
                           </button>
                        </div>
                     )}
                     <div className="relative flex items-center gap-2 bg-[#18181B] border border-white/10 rounded-xl px-3 py-2 text-xs text-gray-300 hover:border-white/30 transition-colors">
                        <Calendar size={14} className="text-gray-400" />
                        <input
                           type="date"
                           value={toInputDate(selectedDate)}
                           onChange={(e) => {
                              const newDate = fromInputDate(e.target.value);
                              if (newDate) setSelectedDate(newDate);
                           }}
                           className="bg-transparent text-gray-200 font-mono text-xs outline-none cursor-pointer"
                        />
                     </div>
                  </div>
               </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-[10px] uppercase font-bold tracking-wider text-gray-400">
                {statusOptions.map(status => {
                   const colorDot = status === 'Enroute to Yard' ? 'text-[#3B82F6]'
                      : status === 'Enroute to Mine' ? 'text-[#22C55E]'
                         : status === 'Loaded' || status === 'Offloaded' ? 'text-[#14B8A6]'
                            : status === 'In the Yard' ? 'text-[#818CF8]'
                               : status === 'Workshop' ? 'text-[#F59E0B]'
                                  : status === 'Breakdown' ? 'text-[#EF4444]'
                                     : status === 'Out of Fuel' ? 'text-[#EAB308]'
                                        : status === 'Others' ? 'text-[#baa2ae]'
                                           : 'text-gray-500';
                  return (
                     <div key={status} className="flex items-center gap-1.5">
                        <span className={colorDot}>●</span>
                        {status}
                     </div>
                  );
               })}
            </div>
         </header>

         <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
            {/* Main Body (Left: Tables) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
               {loadingAssigned ? (
                  <div className="flex h-full items-center justify-center">
                     <Loader2 className="animate-spin text-gray-500" />
                  </div>
               ) : selectedDate === todayStr && hourlyTrackingRows !== undefined && hourlyTrackingRows.length === 0 ? (
                  <div className="py-16 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                     <div className="flex flex-col items-center gap-4">
                        <Clock size={40} className="text-gray-600" />
                        <div>
                           <div className="text-base font-bold text-gray-400 mb-1">No Hourly Updates Yet</div>
                           <div className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                              The live fleet board will populate once hourly tracking data is recorded for today.
                              Click the <span className="text-blue-400 font-bold">Hourly Updates</span> button above to begin logging positions.
                           </div>
                        </div>
                     </div>
                  </div>
               ) : groupedVehicles.length === 0 ? (
                  <div className="py-12 text-center text-gray-500 font-mono text-sm border-2 border-dashed border-white/10 rounded-2xl">
                     No vehicles matching your filters.
                  </div>
               ) : (
                  groupedVehicles.map((group) => {
                     const style = statusStyles[group.originalStatus];
                     const isEnrouteToYard = group.originalStatus === 'Enroute to Yard';
                     return (
                        <div key={group.status} className={cn("rounded-2xl border overflow-hidden", style?.tableClass)}>
                           <div className={cn("px-4 py-2 flex items-center justify-between font-bold text-sm tracking-widest", style?.titleClass)}>
                              <span>{group.status}</span>
                              <span>{group.vehicles.length} TRUCKS</span>
                           </div>
                           <div className="overflow-x-auto w-full">
                              <table className="w-full text-xs text-left bg-[#0E0E11]/80 backdrop-blur-sm min-w-[900px]">
                                 <thead className="text-[10px] uppercase text-gray-400 border-b border-white/5">
                                    <tr>
                                       <th className="p-3 font-medium w-12 text-center animate-pulse">●</th>
                                       <th className="p-3 font-medium w-24">FLEET</th>
                                       <th className="p-3 font-medium w-40">DRIVER</th>
                                       <th className="p-3 font-medium w-48">LOCATION</th>
                                       <th className="p-3 font-medium w-48">EXPECTED (ETA)</th>
                                       {group.originalStatus === 'Out of Fuel' ? (
                                           <>
                                              <th className="p-3 font-medium w-44">REQUESTED FUEL</th>
                                              <th className="p-3 font-medium w-48">STATUS</th>
                                              <th className="p-3 font-medium w-40">FEE</th>
                                              <th className="p-3 font-medium w-32">ACTION</th>
                                           </>
                                        ) : (
                                           <>
                                              {!isEnrouteToYard && (
                                                 <th className="p-3 font-medium w-44">
                                                    {group.originalStatus === 'Enroute to Mine' ? 'LOAD POINT' : 'LOAD / OFFLOAD POINT'}
                                                 </th>
                                              )}
                                              <th className="p-3 font-medium min-w-[220px]">CHIEF COMMENT</th>
                                           </>
                                        )}
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-white/5 font-mono text-[11px] sm:text-xs">
                                    {group.vehicles.map((v: any, index: number) => {
                                       const currentCommentInOptions = commentOptions.includes(v.liveComment);
                                       return (
                                          <tr key={v.id} className="hover:bg-white/5 transition-colors cursor-pointer" onClick={() => openUpdateModal(v)}>
                                             <td className="p-3 text-gray-500 text-center">{index + 1}</td>
                                             <td 
                                                className="p-3 font-bold text-white tracking-wider hover:text-blue-400 cursor-pointer"
                                                onClick={(e) => {
                                                   e.stopPropagation();
                                                   setActiveFleetId(v.id);
                                                   setIsMyFleetOpen(true);
                                                }}
                                             >
                                                {v.id}
                                             </td>
                                             <td className="p-3 text-gray-300 font-sans">{v.driver}</td>

                                             {/* Location Dropdown — writes to hourly_tracking for real-time accuracy */}
                                             <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                <select
                                                   value={v.liveLocation || ''}
                                                   disabled={!isEditable}
                                                   onChange={(e) => {
                                                      const hourKey = `${new Date().getHours()}:00`;
                                                      updateHourlyMutation.mutate({
                                                         fleetNo: v.id,
                                                         hour: hourKey,
                                                         value: e.target.value,
                                                         status: v.liveStatus || v.status || null,
                                                         remark: v.liveComment || v.comment || null,
                                                         driverName: v.driver || v.driverRecord?.full_name || ''
                                                      });
                                                   }}
                                                   className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50"
                                                >
                                                   <option value="" disabled>Select Location...</option>
                                                   {v.liveLocation && !locationOptions.includes(v.liveLocation) && (
                                                      <option key="current-live-loc" value={v.liveLocation}>{v.liveLocation}</option>
                                                   )}
                                                   {locationOptions.map(loc => (
                                                      <option key={loc} value={loc}>{loc}</option>
                                                   ))}
                                                </select>
                                             </td>

                                             {/* ETA Dropdown */}
                                             <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                {isEnrouteToYard ? (
                                                   <select
                                                      value={v.expected_date || ''}
                                                      disabled={!isEditable}
                                                      onChange={(e) => handleInlineChange(v.id, 'expected_date', e.target.value)}
                                                      className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors font-mono disabled:opacity-50"
                                                   >
                                                      <option value="">N/A</option>
                                                      {getSimpleEtaOptions().map(opt => (
                                                         <option key={opt} value={opt}>{opt}</option>
                                                      ))}
                                                   </select>
                                                ) : (
                                                   <select
                                                      value={v.expected_date || ''}
                                                      disabled={!isEditable}
                                                      onChange={(e) => handleInlineChange(v.id, 'expected_date', e.target.value)}
                                                      className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors font-mono disabled:opacity-50"
                                                   >
                                                      <option value="">N/A</option>
                                                      {getEtaOptions().map(opt => (
                                                         <option key={opt} value={opt}>{opt}</option>
                                                      ))}
                                                   </select>
                                                )}
                                             </td>

                                             {/* Out of Fuel specific columns */}
                                             {group.originalStatus === 'Out of Fuel' ? (
                                                <>
                                                   <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                      <select
                                                         value={v.offload_location || ''}
                                                         disabled={!isEditable}
                                                         onChange={(e) => handleInlineChange(v.id, 'offload_location', e.target.value)}
                                                         className="w-full max-w-[150px] bg-[#18181B] text-amber-500 font-bold border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50"
                                                      >
                                                         <option value="">-- Select Fuel --</option>
                                                         {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(amt => (
                                                            <option key={amt} value={`${amt} Litters`}>{amt} Litters</option>
                                                         ))}
                                                      </select>
                                                   </td>

                                                   <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                      <select
                                                         value={v.comment || ''}
                                                         disabled={!isEditable}
                                                         onChange={(e) => handleInlineChange(v.id, 'comment', e.target.value)}
                                                         className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50"
                                                      >
                                                         <option value="">-- Select Status --</option>
                                                         <option value="sent">sent</option>
                                                         <option value="pending">pending</option>
                                                      </select>
                                                   </td>

                                                   <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                      <select
                                                         value={v.last_maintenance || ''}
                                                         disabled={!isEditable}
                                                         onChange={(e) => handleInlineChange(v.id, 'last_maintenance', e.target.value)}
                                                         className="w-full max-w-[150px] bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50"
                                                      >
                                                         <option value="">-- Select Fee --</option>
                                                         <option value="CHARGE">CHARGE</option>
                                                         <option value="TOP UP">TOP UP</option>
                                                      </select>
                                                   </td>

                                                   <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                      <button
                                                         onClick={async () => {
                                                            if (!isEditable) return;
                                                            
                                                            let targetStatus = 'Enroute to Yard';
                                                            try {
                                                               const { data: logs, error: logsErr } = await supabase
                                                                  .from('tracking_logs')
                                                                  .select('status')
                                                                  .eq('vehicle_id', v.id)
                                                                  .neq('status', 'Out of Fuel')
                                                                  .order('timestamp', { ascending: false })
                                                                  .limit(1);
                                                               
                                                               if (!logsErr && logs && logs.length > 0 && logs[0].status) {
                                                                  const prevStatus = logs[0].status;
                                                                  const validStatuses = ['Enroute to Yard', 'Enroute to Mine', 'Loaded', 'In the Yard', 'Breakdown', 'Workshop'];
                                                                  if (validStatuses.includes(prevStatus)) {
                                                                     targetStatus = prevStatus;
                                                                  }
                                                               }
                                                            } catch (e) {
                                                               console.error("Error fetching previous status:", e);
                                                            }

                                                            // Update vehicles status
                                                            const { error } = await supabase.from('vehicles').update({
                                                               status: targetStatus,
                                                               offload_location: '',
                                                               comment: '',
                                                               last_maintenance: ''
                                                            }).eq('id', v.id);
                                                            
                                                            if (error) {
                                                               alert(`Error: ${error.message}`);
                                                            } else {
                                                               // Fetch and update hourly tracking row
                                                               try {
                                                                  const { data: hourlyRows } = await supabase
                                                                     .from('hourly_tracking')
                                                                     .select('*')
                                                                     .eq('date', selectedDate)
                                                                     .eq('fleet_no', v.id);
                                                                  
                                                                  if (hourlyRows && hourlyRows.length > 0) {
                                                                     const hourlyRow = hourlyRows[0];
                                                                     let updatedStatuses = { ...hourlyRow.hourly_statuses };
                                                                     let hasChanges = false;
                                                                     for (const [k, val] of Object.entries(updatedStatuses)) {
                                                                        if (val === 'Out of Fuel') {
                                                                           updatedStatuses[k] = targetStatus;
                                                                           hasChanges = true;
                                                                        }
                                                                     }
                                                                     
                                                                     // If no cell had 'Out of Fuel', update current hour
                                                                     if (!hasChanges) {
                                                                        const currentHourKey = `${new Date().getHours()}:00`;
                                                                        updatedStatuses[currentHourKey] = targetStatus;
                                                                     }

                                                                     await supabase.from('hourly_tracking')
                                                                        .update({
                                                                           hourly_statuses: updatedStatuses,
                                                                           status: targetStatus
                                                                        })
                                                                        .eq('id', hourlyRow.id);
                                                                  } else {
                                                                     // Fallback to update_hourly_cell if no row exists yet
                                                                     const currentHourKey = `${new Date().getHours()}:00`;
                                                                     await supabase.rpc('update_hourly_cell', {
                                                                        p_fleet_no: v.id,
                                                                        p_date: selectedDate,
                                                                        p_hour: currentHourKey,
                                                                        p_location: v.liveLocation || v.location || null,
                                                                        p_status: targetStatus,
                                                                        p_remark: '',
                                                                        p_trainer: authUser?.name || '',
                                                                        p_driver: v.driver || v.driverRecord?.full_name || ''
                                                                     });
                                                                  }
                                                               } catch (err) {
                                                                  console.error("Error updating hourly tracking:", err);
                                                               }

                                                               // Insert tracking log
                                                               await supabase.from('tracking_logs').insert([{
                                                                  vehicle_id: v.id,
                                                                  driver: v.driver || v.driverRecord?.full_name || 'N/A',
                                                                  location: v.liveLocation || v.location || 'N/A',
                                                                  status: targetStatus,
                                                                  comment: 'Fuel received, status reverted.',
                                                                  timestamp: new Date().toISOString()
                                                               }]);

                                                               // Send notification to the notification bar on the dashboard
                                                               await supabase.from('notifications').insert([{
                                                                  title: 'Fuel Received',
                                                                  message: `Vehicle ${v.id} (${v.driver || 'No Driver'}) has received fuel. Status reverted to ${targetStatus}.`,
                                                                  type: 'FUEL',
                                                                  read: false
                                                               }]);

                                                               queryClient.invalidateQueries({ queryKey: ['assignedVehicles'] });
                                                               queryClient.invalidateQueries({ queryKey: ['hourlyTracking', selectedDate] });
                                                               queryClient.invalidateQueries({ queryKey: ['trackingLogs'] });
                                                               queryClient.invalidateQueries({ queryKey: ['notificationsData'] });
                                                            }
                                                         }}
                                                         disabled={!isEditable}
                                                         className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1 shadow-sm w-full"
                                                      >
                                                         <Check size={12} /> Received
                                                      </button>
                                                   </td>
                                                </>
                                             ) : (
                                                <>
                                                   {!isEnrouteToYard && (
                                                      <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                         <select
                                                            value={v.offload_location || 'None'}
                                                            disabled={!isEditable}
                                                            onChange={(e) => {
                                                               const val = e.target.value;
                                                               handleInlineChange(v.id, 'offload_location', val === 'None' ? '' : val);
                                                            }}
                                                            className={cn(
                                                               "w-full max-w-[150px] bg-[#18181B] border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50",
                                                               v.liveStatus === 'Loaded' || v.liveStatus === 'Offloaded' ? 'text-[#2DD4BF] border-[#0D9488]/30 font-bold' : 'text-gray-400'
                                                            )}
                                                         >
                                                            <option value="None">None</option>
                                                            {offloadOptions.map(opt => (
                                                               <option key={opt} value={opt}>{opt}</option>
                                                            ))}
                                                         </select>
                                                      </td>
                                                   )}

                                                   <td className="p-2" onClick={(e) => e.stopPropagation()}>
                                                       {(isEnrouteToYard || group.originalStatus === 'Enroute to Mine') ? (
                                                          <div className="flex items-center gap-2">
                                                             <input
                                                                type="text"
                                                                defaultValue={v.liveComment || v.comment || ''}
                                                                disabled={!isEditable}
                                                                onBlur={(e) => {
                                                                   const val = e.target.value.trim();
                                                                   if (val && isEditable) handleInlineChange(v.id, 'comment', val);
                                                                }}
                                                                onKeyDown={(e) => {
                                                                   if (e.key === 'Enter') {
                                                                      (e.target as HTMLInputElement).blur();
                                                                   }
                                                                }}
                                                                placeholder="Type comment..."
                                                                className="flex-1 min-w-0 bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs focus:border-white/30 outline-none hover:bg-[#202024] transition-colors disabled:opacity-50"
                                                             />
                                                             {isEnrouteToYard && (
                                                                <button
                                                                   onClick={() => nominateFromTrackingMutation.mutate(v)}
                                                                   disabled={nominateFromTrackingMutation.isPending || !isEditable}
                                                                   className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer"
                                                                >
                                                                   {nominateFromTrackingMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : 'Nominate'}
                                                                </button>
                                                             )}
                                                          </div>
                                                       ) : (
                                                          <div className="flex items-center gap-2 w-full">
                                                             <select
                                                                value={v.liveComment || v.comment || ''}
                                                                disabled={!isEditable}
                                                                onChange={(e) => handleInlineChange(v.id, 'comment', e.target.value)}
                                                                className="flex-1 bg-[#18181B] text-gray-300 border border-white/10 rounded-lg px-2 py-1 text-xs cursor-pointer focus:border-white/30 outline-none hover:bg-[#202024] transition-colors truncate disabled:opacity-50"
                                                             >
                                                                <option value="">-- Quick Comment --</option>
                                                                {commentOptions.map(opt => (
                                                                   <option key={opt} value={opt}>{opt}</option>
                                                                ))}
                                                                {!currentCommentInOptions && v.liveComment && (
                                                                   <option key={v.liveComment} value={v.liveComment}>{v.liveComment} (Custom)</option>
                                                                )}
                                                             </select>
                                                             {group.originalStatus === 'In the Yard' && (
                                                                <button
                                                                   onClick={() => nominateFromTrackingMutation.mutate(v)}
                                                                   disabled={nominateFromTrackingMutation.isPending || !isEditable}
                                                                   className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer"
                                                                >
                                                                   {nominateFromTrackingMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : 'Nominate'}
                                                                </button>
                                                             )}
                                                          </div>
                                                       )}
                                                    </td>
                                                </>
                                             )}
                                          </tr>
                                       );
                                    })}
                                 </tbody>
                              </table>
                           </div>
                        </div>
                     );
                  })
               )}
            </div>

            {/* Right Sidebar (Recent Movements + Matrix) */}
            {!isSidebarOpen ? (
               <div className="border-l border-white/5 bg-[#121215] flex flex-col items-center py-4 px-2 shrink-0">
                  <button
                     onClick={() => setIsSidebarOpen(true)}
                     title="Show Recent Movements"
                     className="p-2 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
                  >
                     <PanelRightOpen size={18} />
                  </button>
                  <div className="mt-6 text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold [writing-mode:vertical-rl]">
                     Recent Movements
                  </div>
               </div>
            ) : (
               <div className="w-full md:w-[320px] lg:w-[380px] border-l border-white/5 bg-[#121215] flex flex-col shrink-0">
                  {/* Recent Movements Section */}
                  <div className="p-5 border-b border-white/5 flex items-center justify-between shrink-0">
                     <h3 className="font-medium text-sm text-white">Recent Movements</h3>
                     <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                           <span className="text-[10px] text-gray-500 uppercase font-mono tracking-widest">Live</span>
                        </div>
                        <button
                           onClick={() => setIsSidebarOpen(false)}
                           title="Hide Recent Movements"
                           className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                        >
                           <PanelRightClose size={16} />
                        </button>
                     </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-4">
                     {loadingLogs ? (
                        <div className="flex justify-center p-4"><Loader2 className="animate-spin text-gray-500" /></div>
                     ) : (
                        logs?.slice(0, 5).map((log: any) => (
                           <div key={log.id} className="bg-[#18181B] border border-white/10 rounded-2xl p-4">
                              <div className="flex items-start justify-between mb-4">
                                 <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-gray-400 font-mono text-xs">{log.vehicleId}</div>
                                    <div>
                                       <div className="font-medium text-sm text-white">{log.driver}</div>
                                       <div className="text-[10px] text-gray-500 font-mono">{new Date(log.timestamp).toLocaleTimeString()} • {new Date(log.timestamp).toLocaleDateString()}</div>
                                    </div>
                                 </div>
                                 <div className={cn("px-2 py-0.5 rounded-full text-[9px] uppercase font-bold tracking-widest border", getStatusColor(log.status))}>
                                    {log.status}
                                 </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/5">
                                 <div className="bg-[#0E0E11] rounded-xl p-3 border border-white/5">
                                    <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold flex items-center gap-1"><MapPin size={10} /> Last Location</div>
                                    <div className="text-[11px] text-gray-300 font-mono truncate">{log.location || 'N/A'}</div>
                                 </div>
                                 <div className="bg-[#0E0E11] rounded-xl p-3 border border-white/5">
                                    <div className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold flex items-center gap-1"><MessageSquare size={10} /> Comment</div>
                                    <div className="text-[11px] text-gray-300 font-mono truncate">{log.comment || 'None'}</div>
                                 </div>
                              </div>
                           </div>
                        ))
                     )}

                     {/* Quick Fleet Matrix */}
                     <div className="mt-8 pt-6">
                        <h3 className="font-bold text-sm text-gray-400 mb-4 tracking-widest uppercase text-[11px]">Quick Fleet Matrix</h3>
                        <div className="grid grid-cols-2 gap-6">
                           <div>
                              <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.toYard}</div>
                              <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Trucks to Yard</div>
                           </div>
                           <div>
                              <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.toMine}</div>
                              <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">To the Mine</div>
                           </div>
                           <div>
                              <div className="text-3xl font-black text-indigo-400 font-mono leading-none mb-1">{stats.inYard}</div>
                              <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">In the Yard</div>
                           </div>
                           <div>
                              <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.breakdowns}</div>
                              <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Breakdowns</div>
                           </div>
                            <div>
                               <div className="text-3xl font-black text-white font-mono leading-none mb-1">{stats.workshop}</div>
                               <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">In Workshop</div>
                            </div>
                            <div>
                               <div className="text-3xl font-black font-mono leading-none mb-1" style={{ color: '#baa2ae' }}>{stats.others}</div>
                               <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Other Loads</div>
                            </div>
                           <div className="col-span-2 pt-4 border-t border-white/5 flex items-center justify-between">
                              <div>
                                 <div className="text-3xl font-black text-emerald-400 font-mono leading-none mb-1">{stats.total}</div>
                                 <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Fleet Size</div>
                              </div>
                              <div className="text-right">
                                 <div className="text-3xl font-black text-yellow-500 font-mono leading-none mb-1">{stats.outOfFuel}</div>
                                 <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Trucks Out of Diesel</div>
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            )}
         </div>

         {/* Quick Update Modal */}
         {isUpdateModalOpen && (
            <div className="absolute inset-0 z-50 bg-bg-base/80 dark:bg-[#0E0E11]/80 backdrop-blur-sm flex items-center justify-center p-4">
               <div className="w-full max-w-lg bg-bg-surface border border-border-subtle rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                  <div className="p-6 border-b border-border-subtle flex items-center justify-between">
                     {selectedVehicle ? (
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 bg-[#3B82F6]/10 text-blue-600 dark:text-[#60A5FA] border border-[#3B82F6]/20 rounded-xl flex items-center justify-center font-bold font-mono">
                              {selectedVehicle.id}
                           </div>
                           <div>
                              <h3 className="font-bold text-text-bright">Movement Update</h3>
                              <div className="text-xs text-text-muted">{selectedVehicle.driver}</div>
                           </div>
                        </div>
                     ) : (
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 bg-bg-sidebar text-text-bright border border-border-subtle rounded-xl flex items-center justify-center font-bold">
                              <Plus size={18} />
                           </div>
                           <div>
                              <h3 className="font-bold text-text-bright">New Movement Update</h3>
                              <div className="text-xs text-text-muted">Select an active vehicle to update</div>
                           </div>
                        </div>
                     )}
                     <button onClick={() => setIsUpdateModalOpen(false)} className="text-text-muted hover:text-text-bright p-2 rounded-full hover:bg-bg-sidebar/50 transition-colors">
                        <X size={18} />
                     </button>
                  </div>

                  <form onSubmit={handleUpdate} className="p-6 space-y-5">
                     {!selectedVehicle && (
                        <div className="space-y-1.5">
                           <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest px-1">Select Active Vehicle</label>
                           <select
                              required
                              onChange={e => {
                                 const v = filteredVehicles.find(v => v.id === e.target.value);
                                 if (v) setSelectedVehicle(v);
                              }}
                              className="w-full bg-bg-base border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-text-muted outline-none"
                           >
                              <option value="" disabled selected className="bg-bg-surface text-text-base">Select vehicle...</option>
                              {filteredVehicles.map(v => <option key={v.id} value={v.id} className="bg-bg-surface text-text-base">{v.id} - {v.driver}</option>)}
                           </select>
                        </div>
                     )}

                     {selectedVehicle && (
                        <div className="space-y-5 animate-in slide-in-from-top-2">
                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest px-1">Current Status Category</label>
                              <select
                                 required
                                 value={formData.status}
                                 onChange={e => setFormData({ ...formData, status: e.target.value })}
                                 className="w-full bg-bg-base border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-text-muted outline-none"
                              >
                                 <option value="" disabled className="bg-bg-surface text-text-base">Select Status...</option>
                                 {statusOptions.map(opt => <option key={opt} value={opt} className="bg-bg-surface text-text-base">{opt}</option>)}
                              </select>
                           </div>

                           {(formData.status === 'Loaded' || formData.status === 'Offloaded') && (
                              <div className="space-y-4 animate-in slide-in-from-top-2">
                                 <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-[#14B8A6] uppercase tracking-widest px-1">Where was it loaded / offloaded?</label>
                                    <select
                                       required
                                       value={formData.offload_location}
                                       onChange={e => setFormData({ ...formData, offload_location: e.target.value })}
                                       className="w-full bg-[#14B8A6]/5 border border-[#14B8A6]/20 rounded-xl p-3 text-sm text-text-bright focus:border-[#14B8A6]/50 outline-none"
                                    >
                                       <option value="" disabled className="bg-bg-surface text-text-base">Select Point...</option>
                                       {offloadOptions.map(opt => (
                                          <option key={opt} value={opt} className="bg-bg-surface text-text-base">{opt}</option>
                                       ))}
                                    </select>
                                 </div>
                              </div>
                           )}

                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest px-1">Current Location (Optional)</label>
                              <input
                                 value={formData.location}
                                 onChange={e => setFormData({ ...formData, location: e.target.value })}
                                 placeholder="e.g. Mazabuka Junction"
                                 className="w-full bg-bg-base border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-text-muted outline-none"
                              />
                           </div>

                           <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-text-muted uppercase tracking-widest px-1">Officer's Comment</label>
                              <textarea
                                 required
                                 rows={3}
                                 value={formData.comment}
                                 onChange={e => setFormData({ ...formData, comment: e.target.value })}
                                 placeholder="Details about the movement, delays, or issues..."
                                 className="w-full bg-bg-base border border-border-subtle rounded-xl p-3 text-sm text-text-bright focus:border-text-muted outline-none resize-none"
                              />
                           </div>
                        </div>
                     )}

                     <div className="pt-4 border-t border-border-subtle flex gap-3">
                        <button
                           type="button"
                           onClick={() => setIsUpdateModalOpen(false)}
                           className="flex-1 bg-bg-base border border-border-subtle text-text-bright font-bold py-3.5 rounded-xl hover:bg-bg-sidebar transition-all"
                        >
                           Cancel
                        </button>
                        <button
                           type="submit"
                           disabled={!selectedVehicle || updateMutation.isPending}
                           className="flex-1 bg-text-bright text-bg-surface font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50"
                        >
                           {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : 'Save Update'}
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         )}

         {/* My Fleet Modal */}
         {isMyFleetOpen && (
            <div className="absolute inset-0 z-50 bg-bg-base/80 dark:bg-[#0E0E11]/90 backdrop-blur-md flex items-center justify-center p-4">
               <div className="w-full max-w-4xl bg-bg-surface border border-border-subtle rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 h-[85vh] flex flex-col">
                  {/* Modal Header */}
                  <div className="p-6 border-b border-border-subtle flex items-center justify-between shrink-0 bg-bg-sidebar/50">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#3B82F6]/10 text-blue-600 dark:text-[#60A5FA] border border-[#3B82F6]/20 rounded-xl flex items-center justify-center">
                           <Truck size={20} />
                        </div>
                        <div>
                           <h3 className="font-bold text-lg text-text-bright">My Fleet Overview</h3>
                           <p className="text-xs text-text-muted font-mono">List of all active transport trucks in Kinetic Labs fleet</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-4">
                        {/* Search bar specifically for My Fleet */}
                        <div className="relative flex items-center w-[220px]">
                           <Search size={14} className="absolute left-3 text-text-muted" />
                           <input
                              type="text"
                              value={fleetSearchQuery}
                              onChange={e => setFleetSearchQuery(e.target.value)}
                              placeholder="Filter Fleet (e.g. H044, Daniel)"
                              className="w-full bg-bg-base border border-border-subtle rounded-xl py-1.5 pl-9 pr-4 text-xs text-text-bright focus:border-text-muted outline-none"
                           />
                        </div>
                        <button onClick={() => setIsMyFleetOpen(false)} className="text-text-muted hover:text-text-bright p-2 rounded-full hover:bg-bg-sidebar/50 transition-colors">
                           <X size={20} />
                        </button>
                     </div>
                  </div>

                  {/* Dialog Scroll Body */}
                  <div className="flex-1 overflow-y-auto p-6 bg-bg-base/20 flex flex-col min-h-0">
                     {loadingAssigned ? (
                        <div className="flex h-40 items-center justify-center">
                           <Loader2 className="animate-spin text-text-muted" />
                        </div>
                     ) : (() => {
                        const modalFiltered = assignedVehicles?.filter((v: any) => {
                           if (fleetSearchQuery) {
                              const q = fleetSearchQuery.toLowerCase();
                              return v.id.toLowerCase().includes(q) ||
                                 v.driver.toLowerCase().includes(q) ||
                                 (v.location && v.location.toLowerCase().includes(q)) ||
                                 (v.comment && v.comment.toLowerCase().includes(q));
                           }
                           return true;
                        }) || [];

                        if (modalFiltered.length === 0) {
                           return (
                              <div className="py-12 text-center text-text-muted font-mono text-sm border-2 border-dashed border-border-subtle rounded-2xl">
                                 No vehicle in fleet matched your search "{fleetSearchQuery}".
                              </div>
                           );
                        }

                        const currentSelectedId = modalFiltered.find((v: any) => v.id === activeFleetId) ? activeFleetId : (modalFiltered[0]?.id || null);
                        const selectedActiveVehicle = modalFiltered.find((v: any) => v.id === currentSelectedId);

                        return (
                           <div className="flex flex-col gap-6 h-full min-h-0">
                              {/* Horizontal scrollbar of fleet numbers */}
                              <div className="bg-bg-sidebar/80 border border-border-subtle rounded-2xl p-4 shrink-0">
                                 <div className="flex items-center justify-between mb-3">
                                    <span className="text-[10px] uppercase font-mono tracking-wider text-text-muted">SELECT FLEET VEHICLE ({modalFiltered.length} Active)</span>
                                    {fleetSearchQuery && (
                                       <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">Filtered view</span>
                                    )}
                                 </div>
                                 <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-text-muted/15 scrollbar-track-transparent">
                                    {modalFiltered.map((v: any) => {
                                       const isActive = v.id === currentSelectedId;

                                        const dotColor = v.status === 'Enroute to Yard' ? 'bg-[#3B82F6]'
                                           : v.status === 'Enroute to Mine' ? 'bg-[#22C55E]'
                                              : v.status === 'Loaded' || v.status === 'Offloaded' ? 'bg-[#2DD4BF]'
                                                 : v.status === 'In the Yard' ? 'bg-[#818CF8]'
                                                    : v.status === 'Breakdown' ? 'bg-[#F87171]'
                                                       : v.status === 'Workshop' ? 'bg-[#FBBF24]'
                                                          : v.status === 'Out of Fuel' ? 'bg-[#EAB308]'
                                                             : v.status === 'Others' ? 'bg-[#baa2ae]'
                                                                : 'bg-text-bright';

                                       return (
                                          <button
                                             key={v.id}
                                             type="button"
                                             onClick={() => setActiveFleetId(v.id)}
                                             className={cn(
                                                "shrink-0 min-w-[76px] h-9 rounded-xl border flex items-center justify-center transition-all font-mono text-xs font-bold",
                                                isActive
                                                   ? "bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-500/25"
                                                   : "bg-bg-base border-border-subtle hover:border-text-muted/30 hover:bg-bg-sidebar/30 text-text-base"
                                             )}
                                          >
                                             {v.id}
                                          </button>
                                       );
                                    })}
                                 </div>
                              </div>

                              {/* Split View when clicked */}
                              {selectedActiveVehicle ? (
                                 <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch min-h-0 flex-1 overflow-y-auto">
                                    {/* LEFT COLUMN: DRIVER INFORMATION & SPECS */}
                                    <div className="md:col-span-5 bg-bg-sidebar/30 border border-border-subtle rounded-2xl p-5 flex flex-col justify-between">
                                       <div className="space-y-4">
                                          <div className="flex items-center gap-4 border-b border-border-subtle pb-4">
                                             <img
                                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedActiveVehicle.driver}`}
                                                alt={selectedActiveVehicle.driver}
                                                className="w-14 h-14 rounded-2xl ring-2 ring-blue-500/50 bg-bg-base object-cover shrink-0"
                                                referrerPolicy="no-referrer"
                                             />
                                             <div className="min-w-0">
                                                <div className="text-[10px] uppercase font-bold tracking-widest text-blue-600 dark:text-[#60A5FA]">Active Driver</div>
                                                <h4 className="text-base font-black text-text-bright truncate font-sans uppercase">{selectedActiveVehicle.driver}</h4>
                                                <div className="text-[10px] text-text-muted font-mono mt-0.5 flex items-center gap-1">
                                                   <span className="text-text-muted font-sans">NRC:</span>
                                                   <span className="text-text-base font-bold">{selectedActiveVehicle.driverDetails?.nrc || "N/A"}</span>
                                                </div>
                                             </div>
                                          </div>

                                          <div className="space-y-3">
                                             {/* Driver contact and hardware specs */}
                                             <div className="grid grid-cols-2 gap-2">
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Phone Contact</span>
                                                   <span className="text-[10px] font-mono font-bold text-text-base block truncate mt-0.5">{selectedActiveVehicle.driverDetails?.phone || "N/A"}</span>
                                                </div>
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Truck Status</span>
                                                    <span className={cn(
                                                       "text-[10px] font-bold block truncate mt-0.5 uppercase",
                                                       selectedActiveVehicle.status === "Enroute to Yard" ? "text-blue-600 dark:text-blue-400"
                                                          : selectedActiveVehicle.status === "Enroute to Mine" ? "text-emerald-600 dark:text-emerald-400"
                                                             : selectedActiveVehicle.status === "Loaded" || selectedActiveVehicle.status === "Offloaded" ? "text-teal-600 dark:text-teal-400"
                                                                : selectedActiveVehicle.status === "In the Yard" ? "text-indigo-600 dark:text-indigo-400"
                                                                   : selectedActiveVehicle.status === "Breakdown" ? "text-red-600 dark:text-red-400"
                                                                      : selectedActiveVehicle.status === "Workshop" ? "text-amber-600 dark:text-amber-400"
                                                                         : selectedActiveVehicle.status === "Out of Fuel" ? "text-yellow-600 dark:text-yellow-400"
                                                                            : selectedActiveVehicle.status === "Others" ? "text-[#baa2ae]"
                                                                               : "text-text-base"
                                                    )}>
                                                      {selectedActiveVehicle.status}
                                                   </span>
                                                </div>
                                             </div>

                                             <div className="grid grid-cols-2 gap-2">
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Horse Plate</span>
                                                   <span className="text-[10px] font-mono text-text-base block truncate mt-0.5">{selectedActiveVehicle.horse || "N/A"}</span>
                                                </div>
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Trailer Plate</span>
                                                   <span className="text-[10px] font-mono text-text-base block truncate mt-0.5">{selectedActiveVehicle.trailer || "N/A"}</span>
                                                </div>
                                             </div>

                                             {/* Telemetries */}
                                             <div className="grid grid-cols-2 gap-2">
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted mb-0.5">Fuel Level</span>
                                                   <div className="flex items-center gap-1.5 mt-0.5">
                                                      <div className="flex-1 h-1.5 bg-text-muted/10 rounded-full overflow-hidden">
                                                         <div
                                                            className={cn("h-full rounded-full", (selectedActiveVehicle.telemetry?.fuel || 0) < 20 ? 'bg-red-500' : 'bg-orange-500')}
                                                            style={{ width: `${selectedActiveVehicle.telemetry?.fuel || 0}%` }}
                                                         />
                                                      </div>
                                                      <span className="text-[9px] text-text-base font-bold font-mono">{selectedActiveVehicle.telemetry?.fuel || 0}%</span>
                                                   </div>
                                                </div>
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Current Speed</span>
                                                   <span className="text-[10px] font-mono text-text-base font-bold block truncate mt-0.5">{selectedActiveVehicle.telemetry?.speed || 0} KM/H</span>
                                                </div>
                                             </div>

                                             <div className="grid grid-cols-1 gap-2">
                                                <div className="bg-bg-base/60 p-2.5 rounded-xl border border-border-subtle">
                                                   <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Latest Recorded Location</span>
                                                   <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold block truncate mt-0.5">{selectedActiveVehicle.location || "Transit"}</span>
                                                </div>
                                             </div>

                                             <div>
                                                <span className="block text-[8px] uppercase tracking-wider font-bold text-text-muted">Latest Comment</span>
                                                <div className="text-[10px] text-text-base font-mono bg-bg-base/80 py-1.5 px-2.5 rounded-lg border border-border-subtle mt-0.5 italic truncate uppercase">
                                                   {selectedActiveVehicle.comment || "STABLE & ENROUTE"}
                                                </div>
                                             </div>
                                          </div>
                                       </div>

                                       <button
                                          type="button"
                                          onClick={() => {
                                             setIsMyFleetOpen(false);
                                             openUpdateModal(selectedActiveVehicle);
                                          }}
                                          className="w-full bg-bg-base border border-border-subtle hover:border-blue-500/30 text-text-base hover:text-blue-600 hover:bg-blue-500/5 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all mt-4"
                                       >
                                          <Plus size={12} /> Update Status
                                       </button>
                                    </div>

                                    {/* RIGHT COLUMN: TRIPS DONE & PERFORMANCE */}
                                    <div className="md:col-span-7 bg-bg-sidebar/20 border border-border-subtle rounded-2xl p-5 flex flex-col justify-between">
                                       <div className="space-y-4 col-span-5 h-full">
                                          <div className="flex items-center justify-between border-b border-border-subtle pb-2">
                                             <h4 className="text-xs uppercase tracking-wider font-black text-text-bright flex items-center gap-2">
                                                <Route size={14} className="text-emerald-500" />
                                                <span>Trips Done & Activity Logs</span>
                                             </h4>
                                             <div className="flex items-center gap-2">
                                                <span className="text-[9px] text-text-muted font-mono uppercase">Filter Date:</span>
                                                <input 
                                                   type="date"
                                                   value={filterTripDate}
                                                   onChange={e => setFilterTripDate(e.target.value)}
                                                   className="bg-bg-base border border-border-subtle rounded-lg px-2 py-0.5 text-[10px] text-text-bright outline-none focus:border-text-muted font-mono"
                                                />
                                                {filterTripDate && (
                                                   <button 
                                                      onClick={() => setFilterTripDate('')}
                                                      className="text-[10px] text-red-500 hover:text-red-400 font-mono font-bold"
                                                   >
                                                      CLEAR
                                                   </button>
                                                )}
                                             </div>
                                          </div>

                                          {/* Core Stats indicators */}
                                          <div className="grid grid-cols-3 gap-3">
                                             <div className="bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl text-center">
                                                <span className="block text-2xl font-mono font-black text-emerald-600 dark:text-emerald-400 leading-none">{(realTrips || []).length}</span>
                                                <span className="block text-[8px] uppercase font-bold text-text-muted tracking-wider mt-1">Trips Completed</span>
                                             </div>
                                             <div className="bg-teal-500/5 border border-teal-500/10 p-3 rounded-xl text-center">
                                                <span className="block text-2xl font-mono font-black text-teal-600 dark:text-teal-400 leading-none">{(realTrips || []).filter((t: any) => t.is_loaded_trip).length}</span>
                                                <span className="block text-[8px] uppercase font-bold text-text-muted tracking-wider mt-1">Materials Offloaded</span>
                                             </div>
                                             <div className="bg-purple-500/5 border border-purple-500/10 p-3 rounded-xl text-center">
                                                <span className="block text-xl font-mono font-black text-purple-600 dark:text-purple-400 leading-none truncate">{(selectedActiveVehicle.telemetry?.mileage || 15124).toLocaleString()}</span>
                                                <span className="block text-[8px] uppercase font-bold text-text-muted tracking-wider mt-1">Mileage (KM)</span>
                                             </div>
                                          </div>

                                          {/* Recent trip deliveries logs */}
                                          <div className="space-y-2">
                                             <h5 className="text-[9px] uppercase font-black tracking-widest text-blue-600 dark:text-[#60A5FA] font-mono">Real-Time Movement Timeline</h5>

                                             {(() => {
                                                const matchedLogs = logs?.filter((log: any) => log.vehicleId === selectedActiveVehicle.id) || [];

                                                return (
                                                   <div className="space-y-2.5 max-h-[190px] overflow-y-auto pr-1">
                                                      {/* First render active / real matching movement updates if any */}
                                                      {matchedLogs.map((log: any) => (
                                                         <div key={log.id} className="bg-bg-base/80 border border-blue-500/15 rounded-xl p-2.5 relative flex items-start gap-2.5">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 mt-1.5 animate-pulse" />
                                                            <div className="min-w-0 flex-1">
                                                               <div className="flex items-center justify-between gap-2">
                                                                  <span className="text-[9px] text-blue-600 dark:text-[#60A5FA] font-mono font-black uppercase">LIVE ACTIVE LOG</span>
                                                                  <span className="text-[8px] text-text-muted font-mono">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                               </div>
                                                               <div className="text-[10px] text-text-bright font-black uppercase mt-0.5">{log.status} at {log.location}</div>
                                                               <p className="text-[9px] text-text-muted mt-1 truncate uppercase font-sans italic">"{log.comment}"</p>
                                                            </div>
                                                         </div>
                                                      ))}

                                                      {/* Render historical completed trips */}
                                                      {loadingRealTrips ? (
                                                         <div className="flex justify-center p-4">
                                                            <Loader2 size={16} className="animate-spin text-text-muted" />
                                                         </div>
                                                      ) : (
                                                         (() => {
                                                            const filteredTrips = (realTrips || []).filter((trip: any) => {
                                                               if (filterTripDate) {
                                                                  const dateObj = new Date(trip.timestamp);
                                                                  const year = dateObj.getFullYear();
                                                                  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
                                                                  const day = String(dateObj.getDate()).padStart(2, '0');
                                                                  const tripDateStr = `${year}-${month}-${day}`;
                                                                  return tripDateStr === filterTripDate;
                                                               }
                                                               return true;
                                                            });

                                                            if (filteredTrips.length === 0) {
                                                               return (
                                                                  <div className="py-8 text-center text-text-muted font-mono text-[10px] border border-dashed border-border-subtle rounded-xl uppercase">
                                                                     No route history records found{filterTripDate ? ` for ${filterTripDate}` : ''}
                                                                  </div>
                                                               );
                                                            }

                                                            return filteredTrips.map((trip: any) => (
                                                               <div key={trip.id} className="bg-bg-base/40 border border-border-subtle rounded-xl p-2.5 flex items-start gap-2.5">
                                                                  <div className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                                                                     ✓
                                                                  </div>
                                                                  <div className="min-w-0 flex-1">
                                                                     <div className="flex items-center justify-between gap-2">
                                                                        <div className="flex items-center gap-1.5">
                                                                           <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-mono font-black uppercase">TRIP COMPLETE</span>
                                                                           {trip.is_loaded_trip ? (
                                                                              <span className="text-[8px] bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/25 px-1 rounded font-bold uppercase">LOADED</span>
                                                                           ) : (
                                                                              <span className="text-[8px] bg-gray-500/10 text-gray-500 border border-gray-500/20 px-1 rounded font-bold uppercase">EMPTY</span>
                                                                           )}
                                                                        </div>
                                                                        <span className="text-[8px] text-text-muted font-mono">
                                                                           {new Date(trip.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                                                                        </span>
                                                                     </div>
                                                                     <div className="text-[10px] text-text-base mt-0.5 font-bold uppercase">{trip.route}</div>
                                                                     <p className="text-[9px] text-text-muted mt-0.5 truncate uppercase font-sans italic">Cargo: {trip.materials} • {trip.description}</p>
                                                                  </div>
                                                               </div>
                                                            ));
                                                         })()
                                                      )}
                                                   </div>
                                                );
                                             })()}
                                          </div>
                                       </div>

                                       {/* Small footer tag */}
                                       <div className="text-[8px] text-center text-text-muted uppercase font-mono tracking-widest border-t border-border-subtle pt-2 mt-2">
                                          Verified Logistics Payload • System Secure
                                       </div>
                                    </div>
                                 </div>
                              ) : (
                                 <div className="py-12 text-center text-text-muted font-mono text-sm border-2 border-dashed border-border-subtle rounded-2xl">
                                    Please click on an active fleet number to view driver and trip details.
                                 </div>
                              )}
                           </div>
                        );
                     })()}
                  </div>

                  {/* Modal Footer */}
                  <div className="p-4 border-t border-border-subtle bg-bg-sidebar flex justify-end gap-3 shrink-0">
                     <button
                        onClick={() => setIsMyFleetOpen(false)}
                        className="bg-text-bright text-bg-surface font-bold px-6 py-2 rounded-xl text-xs hover:opacity-95 transition-opacity"
                     >
                        Close Panel
                     </button>
                  </div>
               </div>
            </div>
         )}

         {/* Hourly Updates Spreadsheet Modal */}
         {isHourlyUpdateOpen && (
            <div className="absolute inset-0 z-50 bg-bg-base/85 dark:bg-[#0E0E11]/95 backdrop-blur-md flex items-center justify-center p-4">
               <div className="w-full max-w-[95vw] h-[90vh] bg-bg-surface border border-border-subtle rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col">
                  {/* Modal Header */}
                  <div className="p-6 border-b border-border-subtle flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 bg-bg-sidebar/50">
                     <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center">
                           <Clock size={24} />
                        </div>
                        <div>
                           <h3 className="font-bold text-lg text-text-bright font-sans flex items-center gap-2">
                              <span>GPS Truck Information Tracking Table</span>
                              <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-normal">Active Hourly Tracker</span>
                           </h3>
                           <p className="text-xs text-text-muted font-mono">Real-time spreadsheet logs of daily positional updates (8:00-17:00)</p>
                        </div>
                     </div>

                     <div className="flex flex-wrap items-center gap-4">
                        {/* Date picker for back-dating */}
                        <input
                           type="date"
                           value={toInputDate(selectedDate)}
                           onChange={(e) => {
                              setSelectedDate(fromInputDate(e.target.value));
                              setHistoricalAlert(null);
                           }}
                           className="bg-bg-base border border-border-subtle rounded-xl px-3 py-2 text-xs text-text-bright font-mono outline-none focus:border-white/30 cursor-pointer"
                        />

                        {/* Save Report button */}
                        {isEditable && (
                           <button
                              onClick={async () => {
                                 if (saving) return;
                                 setSaving(true);
                                 try {
                                    await generateReport('trucking', selectedDate, selectedDate);
                                    setHistoricalAlert('Report saved successfully!');
                                    setTimeout(() => setHistoricalAlert(null), 2500);
                                 } catch {
                                    setHistoricalAlert('Failed to save report');
                                    setTimeout(() => setHistoricalAlert(null), 2500);
                                 } finally {
                                    setSaving(false);
                                 }
                              }}
                              disabled={saving}
                              className="bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold px-5 py-2 rounded-xl text-xs transition-colors uppercase tracking-wider disabled:opacity-50 flex items-center gap-2"
                           >
                              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                              {saving ? 'Saving...' : 'Save Report'}
                           </button>
                        )}

                        {/* Search bar specifically for hourly matrix */}
                        <div className="relative flex items-center w-[220px]">
                           <Search size={14} className="absolute left-3 text-text-muted" />
                           <input
                              type="text"
                              value={hourlySearchQuery}
                              onChange={e => setHourlySearchQuery(e.target.value)}
                              placeholder="Filter Fleet Row (e.g. H32, JELLY)"
                              className="w-full bg-bg-base border border-border-subtle rounded-xl py-2 pl-9 pr-4 text-xs text-text-bright focus:border-text-muted outline-none placeholder:text-text-muted/65"
                           />
                        </div>

                        <button onClick={() => setIsHourlyUpdateOpen(false)} className="text-text-muted hover:text-text-bright p-2 rounded-full hover:bg-bg-sidebar/50 transition-colors">
                           <X size={20} />
                        </button>
                     </div>
                  </div>

                  {/* spreadsheet-like coordinate bar */}
                  <div className="px-6 py-3 bg-bg-sidebar/30 border-b border-border-subtle shrink-0 flex flex-wrap items-center justify-between gap-4">
                     <div className="flex items-center gap-6 text-text-muted">
                        <div className="flex items-center gap-2">
                           <span className="font-mono text-text-muted uppercase">Trainer Name:</span>
                           <span className="bg-bg-base border border-border-subtle rounded px-2.5 py-1 text-text-bright text-xs font-mono font-bold uppercase">{authUser?.name || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <span className="font-mono text-text-muted uppercase">Log Date:</span>
                           <span className="bg-bg-base border border-border-subtle rounded px-2.5 py-1 text-text-bright text-xs font-mono font-bold">{selectedDate}</span>
                        </div>
                     </div>

                     <div className="flex items-center gap-3">
                        <div className={cn(
                           "flex items-center gap-1.5 font-mono text-[10px] px-2.5 py-1 rounded-lg border",
                           isEditable
                              ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                              : "text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20"
                        )}>
                           <span className={cn("w-1.5 h-1.5 rounded-full", isEditable ? "bg-emerald-500 dark:bg-emerald-400 animate-pulse" : "bg-yellow-500 dark:bg-yellow-400")} />
                           {isEditable ? 'LIVE DATA' : 'HISTORICAL DATA'}
                        </div>
                     </div>
                  </div>

                  {/* Historical data banner */}
                  {!isEditable && (
                     <div className="px-6 py-2 bg-yellow-500/15 border-b border-yellow-500/30 shrink-0">
                        <span className="text-[11px] text-yellow-500 font-bold uppercase tracking-widest flex items-center gap-2">
                           <span>⚠</span> VIEWING HISTORICAL DATA — READ ONLY
                        </span>
                     </div>
                  )}

                  {/* Toast notification */}
                  {historicalAlert && (
                     <div className="absolute top-32 left-1/2 -translate-x-1/2 z-50 bg-yellow-500/90 text-black px-6 py-2.5 rounded-xl text-xs font-bold shadow-lg animate-in fade-in slide-in-from-top-2">
                        {historicalAlert}
                     </div>
                  )}

                  {/* Spreadsheet container with coordinate headers */}
                  <div className="flex-1 overflow-auto bg-bg-base p-1">
                     {loadingAssigned ? (
                        <div className="flex h-60 items-center justify-center">
                           <Loader2 className="animate-spin text-emerald-500 dark:text-emerald-400" />
                        </div>
                     ) : assignedVehicles?.length === 0 ? (
                        <div className="flex h-60 items-center justify-center text-text-muted font-mono text-sm">
                           No vehicles assigned to your account.
                        </div>
                     ) : (() => {
                        const filteredRows = assignedVehicles?.filter((row: any) => {
                           if (!hourlySearchQuery) return true;
                           const q = hourlySearchQuery.toLowerCase();
                           return row.id.toLowerCase().includes(q) ||
                              row.driver?.toLowerCase().includes(q) ||
                              row.comment?.toLowerCase().includes(q);
                        }) || [];

                        return (
                           <div className="min-w-max border-collapse">
                              {/* Row coordinate letters mock */}
                              <div className="flex bg-bg-sidebar text-[10px] uppercase font-bold tracking-wider font-mono text-text-muted border-b border-border-subtle sticky top-0 z-10 select-none">
                                 <div className="p-3 border-r border-border-subtle w-[50px] text-center bg-bg-sidebar/85">SN</div>
                                 <div className="p-3 border-r border-border-subtle w-[95px] text-center bg-bg-sidebar/85">DATE</div>
                                 <div className="p-3 border-r border-border-subtle w-[190px] bg-bg-sidebar/85">T/NAME</div>
                                 <div className="p-3 border-r border-border-subtle w-[85px] text-center bg-bg-sidebar/85">F/NUMBER</div>
                                 <div className="p-3 border-r border-border-subtle w-[160px] bg-bg-sidebar/85">DRIVER NAME</div>

                                 {["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((hour) => {
                                    const isHighlight = hour === "13:00";
                                    return (
                                       <React.Fragment key={hour}>
                                          <div
                                             className={cn(
                                                "p-3 border-r border-border-subtle w-[100px] text-center shrink-0 bg-bg-sidebar/85",
                                                isHighlight ? "bg-amber-500/20 text-amber-800 dark:text-yellow-300 font-extrabold border-amber-500/40" : ""
                                             )}
                                          >
                                             {hour}
                                          </div>
                                          <div className="p-3 border-r border-[#3B82F6]/30 w-[125px] text-center shrink-0 bg-[#3B82F6]/5 text-blue-600 dark:text-[#60A5FA] font-black text-[9px] uppercase tracking-wider select-none">
                                             {hour} STATUS
                                          </div>
                                       </React.Fragment>
                                    );
                                 })}

                                 <div className="p-3 w-[280px] bg-bg-sidebar/85">REMARK (CHIEF COMMENT)</div>
                              </div>

                              {/* Row blocks */}
                              <div className="divide-y divide-border-subtle bg-bg-surface/50">
                                 {filteredRows.map((row: any, idx: number) => (
                                    <div key={row.id} className="flex hover:bg-bg-sidebar/20 border-b border-border-subtle items-center text-xs font-mono transition-colors">
                                       <div className="p-2.5 border-r border-border-subtle w-[50px] text-center text-text-muted select-none bg-bg-sidebar/10">{idx + 1}</div>
                                       <div className="p-2.5 border-r border-border-subtle w-[95px] text-center text-text-muted truncate">{selectedDate}</div>
                                       <div className="p-2.5 border-r border-border-subtle w-[190px] text-text-base truncate uppercase tracking-tight">{authUser?.name || ''}</div>
                                       <div 
                                           onClick={() => {
                                              setActiveFleetId(row.id);
                                              setIsMyFleetOpen(true);
                                           }}
                                           className="p-2.5 border-r border-border-subtle w-[85px] text-center text-teal-600 dark:text-teal-400 font-bold cursor-pointer hover:bg-teal-500/10 transition-colors"
                                        >
                                           <span className="bg-bg-sidebar/40 px-2.5 py-1 rounded border border-border-subtle font-bold">{row.id}</span>
                                        </div>
                                       <div className="p-2.5 border-r border-border-subtle w-[160px] text-emerald-600 dark:text-emerald-400 font-bold truncate uppercase">{row.driver || row.driverRecord?.full_name || ''}</div>

                                       {/* Hour and Status selector cells in-between */}
                                       {["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((hour) => {
                                          const isHighlight = hour === "13:00";
                                          const hourlyRow = hourlyTrackingRows?.find((h: any) => h.fleet_no === row.id);
                                          const locationVal = hourlyRow?.hours?.[hour] || "";
                                          const statusVal = hourlyRow?.hourly_statuses?.[hour] || "";

                                          // Setup cell drop down colors
                                          const locationCellClass = locationVal === "YARD" ? "text-blue-600 dark:text-blue-400"
                                             : locationVal === "LUSAKA" ? "text-amber-600 dark:text-amber-500"
                                                : locationVal === "KAFUE" ? "text-cyan-600 dark:text-cyan-400 font-black"
                                                   : locationVal === "MAZABUKA" ? "text-indigo-600 dark:text-indigo-400 font-black"
                                                      : locationVal === "CHIKWE" ? "text-pink-600 dark:text-pink-400"
                                                         : locationVal === "MWEMBA" ? "text-amber-600 dark:text-amber-400"
                                                            : locationVal === "PEMBA" ? "text-rose-600 dark:text-rose-400"
                                                               : locationVal === "MINE" ? "text-emerald-600 dark:text-emerald-400"
                                                                  : locationVal === "WORKSHOP" ? "text-rose-600 dark:text-rose-500 font-black"
                                                                     : "text-text-bright";

                                          return (
                                             <React.Fragment key={hour}>
                                                {/* Hour Location Picker */}
                                                <div
                                                   className={cn(
                                                      "relative p-1 border-r border-border-subtle w-[100px] h-[40px] shrink-0",
                                                      isHighlight ? "bg-amber-500/10 border-r-amber-500/30" : ""
                                                   )}
                                                >
                                                   {(() => {
                                                      const cellKey = `${row.id}-${hour}`;
                                                      const editValue = locationEditBuffer[cellKey];
                                                      const displayLocation = editValue !== undefined ? editValue : locationVal;
                                                      const knownLocations = ["YARD", "KAFUE", "LUSAKA", "CHIKWE", "MWEMBA", "PEMBA", "CHOMA", "MAZABUKA", "NDEGEZA", "CHILANGA", "ZAF", "WORKSHOP", "MINE", "BAKOKA", "STANDBY"];
                                                      const driverName = row.driver || row.driverRecord?.full_name || '';
                                                      const hasCustomValue = locationVal !== '' && !knownLocations.includes(locationVal);
                                                      const showCustomInput = editingCustomLoc.has(cellKey) || hasCustomValue;
                                                      const saveLocation = (val: string) => {
                                                         if (!isEditable) {
                                                            setHistoricalAlert('Historical data is view-only. Select today to edit.');
                                                            setTimeout(() => setHistoricalAlert(null), 2500);
                                                            return;
                                                         }
                                                         if (val !== locationVal) {
                                                            updateHourlyMutation.mutate({
                                                               fleetNo: row.id,
                                                               hour,
                                                               value: val,
                                                               driverName
                                                            });
                                                         }
                                                      };
                                                      return (
                                                         <>
                                                            {showCustomInput ? (
                                                               <input
                                                                  value={displayLocation}
                                                                  onChange={(e) => {
                                                                     setLocationEditBuffer(prev => ({ ...prev, [cellKey]: e.target.value }));
                                                                  }}
                                                                  onBlur={(e) => {
                                                                     const val = e.target.value;
                                                                     saveLocation(val);
                                                                     setLocationEditBuffer(prev => {
                                                                        const next = { ...prev };
                                                                        delete next[cellKey];
                                                                        return next;
                                                                     });
                                                                     setEditingCustomLoc(prev => {
                                                                        const n = new Set(prev);
                                                                        n.delete(cellKey);
                                                                        return n;
                                                                     });
                                                                  }}
                                                                  onKeyDown={(e) => {
                                                                     if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                                                  }}
                                                                  className={cn(
                                                                     "bg-transparent font-bold h-full w-full outline-none text-center font-sans text-[11px] py-1 rounded uppercase",
                                                                     locationCellClass
                                                                  )}
                                                               />
                                                            ) : (
                                                               <select
                                                                  value={locationVal}
                                                                  onChange={(e) => {
                                                                     const val = e.target.value;
                                                                     if (val === '__custom__') {
                                                                        setEditingCustomLoc(prev => new Set(prev).add(cellKey));
                                                                     } else {
                                                                        saveLocation(val);
                                                                     }
                                                                  }}
                                                                  className="appearance-none bg-transparent font-bold h-full w-full outline-none text-center cursor-pointer font-sans text-[11px] py-1 rounded uppercase"
                                                               >
                                                                  <option value="" className="bg-bg-surface text-text-muted">-</option>
                                                                  {knownLocations.map(loc => (
                                                                     <option key={loc} value={loc} className="bg-bg-surface text-text-base">{loc}</option>
                                                                  ))}
                                                                  <option value="__custom__" className="bg-bg-surface text-text-base">Other (Custom)...</option>
                                                               </select>
                                                            )}
                                                         </>
                                                      );
                                                   })()}
                                                </div>

                                                {/* Hour-specific Status Picker */}
                                                <div className="relative p-1 border-r border-border-subtle w-[125px] h-[40px] shrink-0">
                                                   <select
                                                      value={statusVal}
                                                      onChange={(e) => {
                                                         if (!isEditable) {
                                                            setHistoricalAlert('Historical data is view-only. Select today to edit.');
                                                            setTimeout(() => setHistoricalAlert(null), 2500);
                                                            return;
                                                         }
                                                         updateHourlyMutation.mutate({
                                                            fleetNo: row.id,
                                                            hour,
                                                            status: e.target.value,
                                                            driverName: row.driver || row.driverRecord?.full_name || ''
                                                         });
                                                      }}
                                                      className={cn(
                                                         "appearance-none font-black h-full w-full outline-none text-center cursor-pointer font-sans text-[10px] py-1 rounded-full select-none uppercase transition-colors",
                                                       statusVal === ""
                                                          ? "border border-dashed border-white/10 text-gray-500 bg-transparent"
                                                          : statusVal === "Enroute to Yard" ? "border border-[#2563EB] bg-[#2563EB]/20 text-[#60A5FA]"
                                                             : statusVal === "Enroute to Mine" ? "border border-[#16A34A] bg-[#16A34A]/20 text-[#4ADE80]"
                                                                : statusVal === "Loaded" || statusVal === "Offloaded" ? "border border-[#0D9488] bg-[#0D9488]/20 text-[#2DD4BF]"
                                                                   : statusVal === "In the Yard" ? "border border-[#4338CA] bg-[#4338CA]/20 text-[#818CF8]"
                                                                      : statusVal === "Breakdown" ? "border border-[#DC2626] bg-[#DC2626]/20 text-[#F87171]"
                                                                         : statusVal === "Workshop" ? "border border-[#D97706] bg-[#D97706]/20 text-[#FBBF24]"
                                                                            : statusVal === "Out of Fuel" ? "border border-[#EAB308] bg-[#EAB308]/20 text-[#FDE047]"
                                                                               : statusVal === "Others" ? "border border-[#baa2ae] bg-[#baa2ae]/20 text-[#d4c4cc]"
                                                                                  : "border border-white/10 text-text-bright bg-transparent"
                                                      )}
                                                   >
                                                       <option value="" className="bg-bg-surface text-text-muted">-</option>
                                                       <option value="Enroute to Yard" className="bg-bg-surface text-blue-600 dark:text-[#60A5FA]">ENROUTE YARD</option>
                                                       <option value="Enroute to Mine" className="bg-bg-surface text-emerald-600 dark:text-[#4ADE80]">ENROUTE MINE</option>
                                                       <option value="Loaded" className="bg-bg-surface text-teal-600 dark:text-[#2DD4BF]">LOADED</option>
                                                       <option value="Offloaded" className="bg-bg-surface text-teal-600 dark:text-[#2DD4BF]">OFFLOADED</option>
                                                       <option value="In the Yard" className="bg-bg-surface text-indigo-600 dark:text-[#818CF8]">IN THE YARD</option>
                                                       <option value="Breakdown" className="bg-bg-surface text-red-600 dark:text-[#F87171]">BREAKDOWN</option>
                                                       <option value="Workshop" className="bg-bg-surface text-amber-600 dark:text-[#FBBF24]">WORKSHOP</option>
                                                       <option value="Out of Fuel" className="bg-bg-surface text-yellow-400">OUT OF FUEL</option>
                                                       <option value="Others" className="bg-bg-surface text-[#baa2ae]">OTHER LOAD</option>
                                                   </select>
                                                </div>
                                             </React.Fragment>
                                          );
                                       })}

                                       {/* Remark text input */}
                                       <div className="p-1 w-[280px] h-[40px] flex items-center">
                                          <input
                                             type="text"
                                             placeholder="Press key to update note..."
                                             value={row.comment || ''}
                                             onChange={(e) => {
                                                if (!isEditable) {
                                                   setHistoricalAlert('Historical data is view-only. Select today to edit.');
                                                   setTimeout(() => setHistoricalAlert(null), 2500);
                                                   return;
                                                }
                                                updateHourlyMutation.mutate({
                                                   fleetNo: row.id,
                                                   remark: e.target.value
                                                });
                                             }}
                                             className="w-full h-full bg-transparent px-2.5 text-xs text-text-base border-none outline-none focus:bg-bg-sidebar/20 font-sans placeholder:text-text-muted/40 rounded uppercase"
                                          />
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        );
                     })()}
                  </div>

                  {/* Modal Footer */}
                  <div className="p-4 border-t border-border-subtle bg-bg-sidebar flex items-center justify-between shrink-0">
                     <div className="text-[10px] text-text-muted font-mono tracking-wide uppercase">
                        Total Assigned Fleet: {assignedVehicles?.length || 0} Vehicles
                     </div>
                     <button
                        onClick={() => setIsHourlyUpdateOpen(false)}
                        className="bg-emerald-500 text-black font-extrabold px-8 py-2.5 rounded-xl text-xs hover:bg-emerald-450 transition-colors uppercase tracking-wider"
                     >
                        Close Spreadsheet Panel
                     </button>
                  </div>
               </div>
            </div>
         )}

      </main>
   );
}

