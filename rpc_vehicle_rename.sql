  -- ============================================================
  -- VEHICLE ID RENAME RPC + FK CASCADE MIGRATION
  -- Run this in your Supabase SQL Editor:
  -- https://supabase.com/dashboard/project/dmhcpzyyzcztocglqksu/sql/new
  --
  -- Three steps:
  --   1. Fixes date columns to text (PostgREST sends empty strings for nulls)
  --   2. Migrates all FK constraints to ON UPDATE CASCADE
  --   3. Creates/updates the update_vehicle_id RPC
  -- ============================================================

  -- ============================================================
  -- STEP 1: Fix date columns to text
  -- PostgREST serializes null as '' which can't cast to date
  -- ============================================================
  ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text;
  ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text;

  -- ============================================================
  -- STEP 2: Migrate FK constraints to include ON UPDATE CASCADE
  -- ============================================================
  DO $$ BEGIN
    ALTER TABLE public.tracking_logs
      DROP CONSTRAINT IF EXISTS tracking_logs_vehicle_id_fkey,
      ADD CONSTRAINT tracking_logs_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE SET NULL;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.out_of_fuel_logs
      DROP CONSTRAINT IF EXISTS out_of_fuel_logs_vehicle_id_fkey,
      ADD CONSTRAINT out_of_fuel_logs_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.daily_snapshots
      DROP CONSTRAINT IF EXISTS daily_snapshots_vehicle_id_fkey,
      ADD CONSTRAINT daily_snapshots_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.nominations
      DROP CONSTRAINT IF EXISTS nominations_vehicle_id_fkey,
      ADD CONSTRAINT nominations_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE CASCADE;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.drivers
      DROP CONSTRAINT IF EXISTS drivers_vehicle_id_fkey,
      ADD CONSTRAINT drivers_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE SET NULL;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.trips
      DROP CONSTRAINT IF EXISTS trips_truck_id_fkey,
      ADD CONSTRAINT trips_truck_id_fkey
      FOREIGN KEY (truck_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE SET NULL;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  DO $$ BEGIN
    ALTER TABLE public.fuel_logs
      DROP CONSTRAINT IF EXISTS fuel_logs_vehicle_id_fkey,
      ADD CONSTRAINT fuel_logs_vehicle_id_fkey
      FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id) ON UPDATE CASCADE ON DELETE SET NULL;
  EXCEPTION WHEN undefined_object THEN NULL;
  END $$;

  -- ============================================================
  -- STEP 3: Create / replace the update_vehicle_id RPC
  -- ============================================================
  -- Note: With ON UPDATE CASCADE on all FK constraints,
  -- the parent UPDATE auto-propagates to FK-linked tables.
  -- The explicit child UPDATEs below are kept for:
  --   - Redundancy / safety
  --   - Soft-reference tables without FK constraints
  --     (workshop_logs, hourly_tracking, driver_attendance, security_codes)
  -- ============================================================

  CREATE OR REPLACE FUNCTION update_vehicle_id(old_id text, new_id text)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = ''
  AS $$
  BEGIN
    -- Update the parent PK first — FK CASCADE propagates to child tables
    UPDATE public.vehicles SET id = new_id WHERE id = old_id;

    -- Soft-reference tables (no FK constraints, must be explicit)
    UPDATE public.workshop_logs      SET vehicle_id = new_id WHERE vehicle_id = old_id;
    UPDATE public.hourly_tracking    SET fleet_no = LPAD(SUBSTRING(new_id FROM 2), 2, '0') WHERE fleet_no ~ '^\d+$' AND CAST(fleet_no AS integer) = CAST(SUBSTRING(old_id FROM 2) AS integer);
    UPDATE public.security_codes     SET target_vehicle = new_id WHERE target_vehicle = old_id;
  END;
  $$;

  GRANT EXECUTE ON FUNCTION public.update_vehicle_id TO anon;
  GRANT EXECUTE ON FUNCTION public.update_vehicle_id TO authenticated;
