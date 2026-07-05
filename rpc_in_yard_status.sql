-- ============================================================
-- MIGRATION: Add "In the Yard" vehicle status
-- Creates a vehicle_statuses reference table seeded with
-- all valid status values for data integrity and future
-- dynamic status management.
-- ============================================================

-- 1. Create vehicle_statuses reference table
CREATE TABLE IF NOT EXISTS public.vehicle_statuses (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  color TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Seed all vehicle statuses (idempotent via ON CONFLICT)
INSERT INTO public.vehicle_statuses (name, label, color, sort_order) VALUES
  ('Enroute to Yard', 'Enroute to Yard', '#2563EB', 1),
  ('Enroute to Mine', 'Enroute to Mine', '#16A34A', 2),
  ('Offloaded', 'Offloaded', '#0D9488', 3),
  ('In the Yard', 'In the Yard', '#4338CA', 4),
  ('Breakdown', 'Breakdown', '#DC2626', 5),
  ('Workshop', 'Workshop', '#D97706', 6),
  ('Out of Fuel', 'Out of Fuel', '#EAB308', 7)
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.vehicle_statuses DISABLE ROW LEVEL SECURITY;
