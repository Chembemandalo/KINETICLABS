-- ============================================================
-- KINETIC LABS NOMINATION & NOTIFICATION SCHEMA MIGRATION
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Create nominations table
CREATE TABLE IF NOT EXISTS public.nominations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_name text,
  horse_no text,
  trailer_no text,
  contact text,
  loading_point text,
  destination text,
  cargo text,
  status text DEFAULT 'PENDING',
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Disable Row Level Security for custom cookie-based auth
ALTER TABLE public.nominations DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.nominations TO anon;
GRANT ALL ON TABLE public.nominations TO authenticated;

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'NOMINATION',
  read boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  target_department text,
  target_role text
);

-- Disable Row Level Security for custom cookie-based auth
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.notifications TO anon;
GRANT ALL ON TABLE public.notifications TO authenticated;
