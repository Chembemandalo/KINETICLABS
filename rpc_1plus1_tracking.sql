-- 1+1 Tracking Integration Migration
-- Adds: offloading_point, downtime_exception columns to trips
-- Creates: daily_snapshots table for backtracking

-- Add new columns to trips table (idempotent)
ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS offloading_point text;
ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS downtime_exception boolean DEFAULT false;

-- Create daily_snapshots table for historical backtracking
CREATE TABLE IF NOT EXISTS public.daily_snapshots (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  date date NOT NULL,
  vehicle_id text NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  snapshot jsonb NOT NULL,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(date, vehicle_id)
);

-- Grant access (RLS is disabled, but permissions still needed)
GRANT ALL ON public.daily_snapshots TO anon;
