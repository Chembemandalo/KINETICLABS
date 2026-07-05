-- ============================================================
-- KINETIC LABS v2 SCHEMA MIGRATION
-- Run this AFTER schema_complete.sql in Supabase SQL Editor
-- Adds: Auth columns, Trips, Driver Targets, Fuel Logs, Reports, RLS
-- ============================================================

-- ============================================================
-- PART 1: EXTEND EXISTING TABLES
-- ============================================================

-- Extend profiles for Auth + Onboarding + Duty + Scoring
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE,
  ADD COLUMN IF NOT EXISTS onboarding_status text DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS duty_status text DEFAULT 'OFF_DUTY',
  ADD COLUMN IF NOT EXISTS assigned_vehicle_ids text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS weekly_score integer DEFAULT 0;

-- Extend drivers for Excel import fields
ALTER TABLE public.drivers
  ADD COLUMN IF NOT EXISTS fleet text,
  ADD COLUMN IF NOT EXISTS horse_no text,
  ADD COLUMN IF NOT EXISTS chassis_number text,
  ADD COLUMN IF NOT EXISTS trailer_no text,
  ADD COLUMN IF NOT EXISTS trailer_chassis text,
  ADD COLUMN IF NOT EXISTS emergency_contact text,
  ADD COLUMN IF NOT EXISTS emergency_phone text,
  ADD COLUMN IF NOT EXISTS belly_tank text,
  ADD COLUMN IF NOT EXISTS passport_number text,
  ADD COLUMN IF NOT EXISTS passport_issue text,
  ADD COLUMN IF NOT EXISTS passport_expiry text,
  ADD COLUMN IF NOT EXISTS license_number text,
  ADD COLUMN IF NOT EXISTS license_class text,
  ADD COLUMN IF NOT EXISTS license_expiry text,
  ADD COLUMN IF NOT EXISTS psv_category text,
  ADD COLUMN IF NOT EXISTS psv_expiry text,
  ADD COLUMN IF NOT EXISTS toll_card text,
  ADD COLUMN IF NOT EXISTS remarks text;

-- ============================================================
-- PART 2: NEW TABLES
-- ============================================================

-- 16. TRIPS (Core Operational Log)
CREATE TABLE IF NOT EXISTS public.trips (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  truck_id text REFERENCES public.vehicles(id) ON DELETE SET NULL,
  driver_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  route_origin text,
  route_destination text,
  start_time timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  end_time timestamp with time zone,
  is_empty_trip boolean DEFAULT false NOT NULL,
  is_loaded_trip boolean DEFAULT false NOT NULL,
  total_score integer GENERATED ALWAYS AS (
    CASE WHEN is_empty_trip THEN 1 ELSE 0 END +
    CASE WHEN is_loaded_trip THEN 1 ELSE 0 END
  ) STORED,
  status text DEFAULT 'IN_PROGRESS',
  materials text,
  comment text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.trips DISABLE ROW LEVEL SECURITY;

-- 17. DRIVER TARGETS (Configurable Goals per Driver)
CREATE TABLE IF NOT EXISTS public.driver_targets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  min_score integer DEFAULT 2 NOT NULL,
  recommended_score integer DEFAULT 3 NOT NULL,
  excellent_score integer DEFAULT 4 NOT NULL,
  weekly_target_loaded_trips integer DEFAULT 2 NOT NULL,
  effective_from date DEFAULT CURRENT_DATE NOT NULL,
  effective_to date,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(profile_id, effective_from)
);
ALTER TABLE public.driver_targets DISABLE ROW LEVEL SECURITY;

-- 18. FUEL LOGS
CREATE TABLE IF NOT EXISTS public.fuel_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id text REFERENCES public.vehicles(id) ON DELETE SET NULL,
  driver_name text,
  date date DEFAULT CURRENT_DATE NOT NULL,
  location text,
  fuel_level_before integer DEFAULT 0,
  fuel_level_after integer DEFAULT 0,
  litres_added numeric DEFAULT 0,
  reason_for_shortage text,
  reported_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.fuel_logs DISABLE ROW LEVEL SECURITY;

-- 19. REPORTS (Generated Report Metadata)
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  report_type text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  generated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  generated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text DEFAULT 'ACTIVE',
  data jsonb DEFAULT '{}',
  CONSTRAINT valid_report_type CHECK (report_type IN ('trucking', 'maintenance', 'fuel_shortages', 'weekly_summary'))
);
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;

-- 20. USER SETTINGS (User Preferences)
CREATE TABLE IF NOT EXISTS public.user_settings (
  profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme text DEFAULT 'dark' NOT NULL CHECK (theme IN ('dark', 'light')),
  unit_system text DEFAULT 'metric' NOT NULL CHECK (unit_system IN ('metric', 'imperial')),
  refresh_interval integer DEFAULT 30 NOT NULL,
  sound_alerts boolean DEFAULT true NOT NULL,
  speed_limit integer DEFAULT 80 NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- PART 3: DISABLE ROW-LEVEL SECURITY (no Supabase Auth)
-- ============================================================

-- RLS is disabled because the app uses custom cookie-based auth (not Supabase Auth).
-- Without a Supabase Auth session, auth.uid() is always null and
-- all RLS policies would reject every query.

ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.hourly_tracking DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.hourly_tracking DROP CONSTRAINT IF EXISTS hourly_tracking_fleet_no_date_key;
ALTER TABLE public.hourly_tracking ADD CONSTRAINT hourly_tracking_fleet_no_date_key UNIQUE (fleet_no, date);
ALTER TABLE public.workshop_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.module_permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_permissions_override DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.fleet_allocations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_rights DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_codes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_metrics DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_shipments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.dashboard_volume_data DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_targets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;

-- Grant full table access to anon role (no Supabase Auth, so all users are anon)
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;

-- ============================================================
-- PART 5: UPDATED RPC FUNCTIONS
-- ============================================================

-- Drop old RPCs first (they can't be modified with new DDL)
-- Run the create_schema_tables() below still works as expected for the existing tables
-- New RPC for v2 migration

CREATE OR REPLACE FUNCTION migrate_schema_v2()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Extend profiles
  ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE,
    ADD COLUMN IF NOT EXISTS onboarding_status text DEFAULT 'PENDING',
    ADD COLUMN IF NOT EXISTS duty_status text DEFAULT 'OFF_DUTY',
    ADD COLUMN IF NOT EXISTS assigned_vehicle_ids text[] DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS weekly_score integer DEFAULT 0;

  -- Extend drivers for Excel import fields
  ALTER TABLE public.drivers
    ADD COLUMN IF NOT EXISTS fleet text,
    ADD COLUMN IF NOT EXISTS horse_no text,
    ADD COLUMN IF NOT EXISTS chassis_number text,
    ADD COLUMN IF NOT EXISTS trailer_no text,
    ADD COLUMN IF NOT EXISTS trailer_chassis text,
    ADD COLUMN IF NOT EXISTS emergency_contact text,
    ADD COLUMN IF NOT EXISTS emergency_phone text,
    ADD COLUMN IF NOT EXISTS belly_tank text,
    ADD COLUMN IF NOT EXISTS passport_number text,
    ADD COLUMN IF NOT EXISTS passport_issue text,
    ADD COLUMN IF NOT EXISTS passport_expiry text,
    ADD COLUMN IF NOT EXISTS license_number text,
    ADD COLUMN IF NOT EXISTS license_class text,
    ADD COLUMN IF NOT EXISTS license_expiry text,
    ADD COLUMN IF NOT EXISTS psv_category text,
    ADD COLUMN IF NOT EXISTS psv_expiry text,
    ADD COLUMN IF NOT EXISTS toll_card text,
    ADD COLUMN IF NOT EXISTS remarks text;

  -- Create trips
  CREATE TABLE IF NOT EXISTS public.trips (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    truck_id text REFERENCES public.vehicles(id) ON DELETE SET NULL,
    driver_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    route_origin text, route_destination text,
    start_time timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    end_time timestamp with time zone,
    is_empty_trip boolean DEFAULT false NOT NULL,
    is_loaded_trip boolean DEFAULT false NOT NULL,
    total_score integer GENERATED ALWAYS AS (
      CASE WHEN is_empty_trip THEN 1 ELSE 0 END +
      CASE WHEN is_loaded_trip THEN 1 ELSE 0 END
    ) STORED,
    status text DEFAULT 'IN_PROGRESS', materials text, comment text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
  );

  -- Create driver_targets
  CREATE TABLE IF NOT EXISTS public.driver_targets (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    min_score integer DEFAULT 2 NOT NULL,
    recommended_score integer DEFAULT 3 NOT NULL,
    excellent_score integer DEFAULT 4 NOT NULL,
    weekly_target_loaded_trips integer DEFAULT 2 NOT NULL,
    effective_from date DEFAULT CURRENT_DATE NOT NULL,
    effective_to date,
    assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(profile_id, effective_from)
  );

  -- Create fuel_logs
  CREATE TABLE IF NOT EXISTS public.fuel_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    vehicle_id text REFERENCES public.vehicles(id) ON DELETE SET NULL,
    driver_name text, date date DEFAULT CURRENT_DATE NOT NULL,
    location text, fuel_level_before integer DEFAULT 0,
    fuel_level_after integer DEFAULT 0, litres_added numeric DEFAULT 0,
    reason_for_shortage text,
    reported_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
  );

  -- Create reports
  CREATE TABLE IF NOT EXISTS public.reports (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    report_type text NOT NULL, period_start date NOT NULL,
    period_end date NOT NULL,
    generated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    generated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    status text DEFAULT 'ACTIVE', data jsonb DEFAULT '{}',
    CONSTRAINT valid_report_type CHECK (report_type IN ('trucking', 'maintenance', 'fuel_shortages', 'weekly_summary'))
  );

  -- Create user_settings
  CREATE TABLE IF NOT EXISTS public.user_settings (
    profile_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    theme text DEFAULT 'dark' NOT NULL CHECK (theme IN ('dark', 'light')),
    unit_system text DEFAULT 'metric' NOT NULL CHECK (unit_system IN ('metric', 'imperial')),
    refresh_interval integer DEFAULT 30 NOT NULL,
    sound_alerts boolean DEFAULT true NOT NULL,
    speed_limit integer DEFAULT 80 NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
  );

  -- Disable RLS on new tables (existing tables already handled)
  ALTER TABLE public.trips DISABLE ROW LEVEL SECURITY;
  ALTER TABLE public.driver_targets DISABLE ROW LEVEL SECURITY;
  ALTER TABLE public.fuel_logs DISABLE ROW LEVEL SECURITY;
  ALTER TABLE public.reports DISABLE ROW LEVEL SECURITY;
  ALTER TABLE public.user_settings DISABLE ROW LEVEL SECURITY;

  RETURN 'v2 migration completed: columns added, tables created';
END;
$$;

-- SECURITY DEFINER RPC to let new users create their own profile during sign-up
-- (bypasses RLS because auth.uid() is null when email confirmation is enabled)
CREATE OR REPLACE FUNCTION public.create_profile_for_signup(
  p_auth_user_id uuid,
  p_full_name text,
  p_department text,
  p_contact_phone text,
  p_nrc text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    auth_user_id, full_name, department, system_role, status,
    contact_phone, nrc, onboarding_status, duty_status
  ) VALUES (
    p_auth_user_id, p_full_name, p_department, 'DRIVER', 'ACTIVE',
    p_contact_phone, p_nrc, 'PENDING', 'OFF_DUTY'
  );
END;
$$;

-- SECURITY DEFINER RPC for admin to create/update profiles (bypasses RLS)
CREATE OR REPLACE FUNCTION public.admin_upsert_profile(
  p_id uuid DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_department text DEFAULT NULL,
  p_system_role text DEFAULT 'OFFICER',
  p_status text DEFAULT 'ACTIVE',
  p_contact_phone text DEFAULT NULL,
  p_contact_email text DEFAULT NULL,
  p_nrc text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_id IS NOT NULL THEN
    UPDATE public.profiles SET
      full_name = COALESCE(p_full_name, full_name),
      department = COALESCE(p_department, department),
      system_role = COALESCE(p_system_role, system_role),
      status = COALESCE(p_status, status),
      contact_phone = COALESCE(p_contact_phone, contact_phone),
      contact_email = COALESCE(p_contact_email, contact_email),
      nrc = COALESCE(p_nrc, nrc)
    WHERE id = p_id;
    v_id := p_id;
  ELSE
    INSERT INTO public.profiles (
      full_name, department, system_role, status,
      contact_phone, contact_email, nrc,
      onboarding_status, duty_status
    ) VALUES (
      p_full_name, COALESCE(p_department, 'Trucking'), COALESCE(p_system_role, 'OFFICER'), COALESCE(p_status, 'ACTIVE'),
      p_contact_phone, p_contact_email, p_nrc,
      'PENDING', 'OFF_DUTY'
    )
    RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_upsert_profile TO anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_profile(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.profiles WHERE id = p_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_profile TO anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_profile TO authenticated;

-- ============================================================
-- PART 6: seed_demo_data — Removed per production cleanup
-- ============================================================

CREATE OR REPLACE FUNCTION seed_demo_data()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$ BEGIN RETURN 'Seed function removed in production.'; END; $$;
