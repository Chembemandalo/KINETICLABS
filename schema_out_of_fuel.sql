-- ============================================================
-- KINETIC LABS — OUT OF FUEL LOGS SCHEMA
-- Run in your Supabase SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS public.out_of_fuel_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_name text NOT NULL,
  location text NOT NULL,
  litres_needed numeric DEFAULT 0,
  status text DEFAULT 'Pending', -- 'Pending', 'Resolved'
  reported_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  resolved_at timestamp with time zone,
  reported_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  comment text
);

-- Disable Row Level Security (RLS is handled in application tier)
ALTER TABLE public.out_of_fuel_logs DISABLE ROW LEVEL SECURITY;
