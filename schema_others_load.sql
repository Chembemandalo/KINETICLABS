-- ============================================================
-- OTHER LOADS / STOCK TRANSFER TABLE
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. OTHER LOADS (Tracking for Other Loads / Stock Transfers)
CREATE TABLE IF NOT EXISTS public.other_loads (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_name text,
  load_type text NOT NULL DEFAULT 'Other Load',  -- 'Other Load' or 'Stock Transfer'
  cargo_description text,
  origin text,
  destination text,
  tonnage numeric,
  status text DEFAULT 'ACTIVE',  -- 'ACTIVE', 'COMPLETED', 'CANCELLED'
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

ALTER TABLE public.other_loads DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.other_loads TO anon;
GRANT ALL ON TABLE public.other_loads TO authenticated;

-- ============================================================
-- Add to create_schema_tables() RPC function
-- Run this separately if the RPC function already exists
-- ============================================================

CREATE OR REPLACE FUNCTION create_schema_tables()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Existing tables...

  CREATE TABLE IF NOT EXISTS public.other_loads (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    vehicle_id text NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
    driver_name text,
    load_type text NOT NULL DEFAULT 'Other Load',
    cargo_description text,
    origin text,
    destination text,
    tonnage numeric,
    status text DEFAULT 'ACTIVE',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
  );
  ALTER TABLE public.other_loads DISABLE ROW LEVEL SECURITY;

  RETURN 'Other loads table created successfully';
END;
$$;