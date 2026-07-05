-- SQL Script to create Admin Dashboard metadata tables
-- Run this in your Supabase SQL Editor to make columns persistent in the cloud.

-- 1. Table for System Role to Module Access Permissions
CREATE TABLE IF NOT EXISTS public.module_permissions (
  role text PRIMARY KEY,
  modules text[] NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Table for Individual User Module Permission Overrides
CREATE TABLE IF NOT EXISTS public.user_permissions_override (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  modules text[] NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Table for Fleet Operator & Telemetry Module Allocation
CREATE TABLE IF NOT EXISTS public.fleet_allocations (
  vehicle_id text PRIMARY KEY,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  telemetry_modules text[] NOT NULL, -- e.g. ['gps', 'speed', 'fuel', 'diagnostics']
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Table for Security Authorization Override Rights
CREATE TABLE IF NOT EXISTS public.security_rights (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  speed_override boolean DEFAULT false NOT NULL,
  engine_stop boolean DEFAULT false NOT NULL,
  remote_lockout boolean DEFAULT false NOT NULL,
  maintenance_release boolean DEFAULT false NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Table for Generated Security Authorization Codes (Audit Trail)
CREATE TABLE IF NOT EXISTS public.security_codes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  code text NOT NULL,
  type text NOT NULL, -- e.g. 'speed_override', 'engine_stop', etc.
  target_vehicle text NOT NULL,
  authorized_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text DEFAULT 'ACTIVE' NOT NULL, -- 'ACTIVE', 'REVOKED', 'USED'
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Table for Drivers and their mapping to Operators/Truckers and Vehicles
CREATE TABLE IF NOT EXISTS public.drivers (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  nrc text,
  phone text,
  assigned_officer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  vehicle_id text REFERENCES public.vehicles(id) ON DELETE SET NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Disable Row Level Security (RLS) for testing playground
ALTER TABLE public.module_permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions_override DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_allocations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_rights DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_codes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers DISABLE ROW LEVEL SECURITY;

-- Seed default role-to-module mappings
INSERT INTO public.module_permissions (role, modules) VALUES
('ADMIN', ARRAY['dashboard', 'orders', 'vehicles', 'truckers', 'tracking', 'workshop', 'reports', 'admin', 'settings', 'finance', 'analytics']),
('MANAGEMENT', ARRAY['dashboard', 'orders', 'vehicles', 'truckers', 'tracking', 'reports', 'settings', 'analytics']),
('OFFICER', ARRAY['dashboard', 'vehicles', 'truckers', 'tracking', 'workshop', 'reports'])
ON CONFLICT (role) DO UPDATE SET modules = EXCLUDED.modules;
