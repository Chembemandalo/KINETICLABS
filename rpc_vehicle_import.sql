-- ============================================================
-- VEHICLE IMPORT SCHEMA & RPC
-- Run this in your Supabase SQL Editor
-- Ensures vehicles table exists with all import columns,
-- then creates an RPC for bulk vehicle import via Excel.
-- ============================================================

-- Ensure vehicles table exists with all columns needed for import
CREATE TABLE IF NOT EXISTS public.vehicles (
  id text PRIMARY KEY,
  status text DEFAULT 'Enroute to Yard',
  driver text DEFAULT '',
  driver_nrc text DEFAULT '',
  driver_phone text DEFAULT '',
  horse text DEFAULT '',
  trailer text DEFAULT '',
  trips_made integer DEFAULT 0,
  offloads_materials integer DEFAULT 0,
  last_maintenance text DEFAULT '',
  expected_date text DEFAULT '',
  comment text DEFAULT '',
  location text DEFAULT '',
  offload_location text DEFAULT '',
  fuel integer DEFAULT 100,
  speed integer DEFAULT 0,
  mileage integer DEFAULT 0
);
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;

-- Add any missing columns (safe to run repeatedly)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'horse') THEN
    ALTER TABLE public.vehicles ADD COLUMN horse text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'trailer') THEN
    ALTER TABLE public.vehicles ADD COLUMN trailer text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'driver_nrc') THEN
    ALTER TABLE public.vehicles ADD COLUMN driver_nrc text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'driver_phone') THEN
    ALTER TABLE public.vehicles ADD COLUMN driver_phone text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'last_maintenance') THEN
    ALTER TABLE public.vehicles ADD COLUMN last_maintenance text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'expected_date') THEN
    ALTER TABLE public.vehicles ADD COLUMN expected_date text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'comment') THEN
    ALTER TABLE public.vehicles ADD COLUMN comment text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'offload_location') THEN
    ALTER TABLE public.vehicles ADD COLUMN offload_location text DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'trips_made') THEN
    ALTER TABLE public.vehicles ADD COLUMN trips_made integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'offloads_materials') THEN
    ALTER TABLE public.vehicles ADD COLUMN offloads_materials integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'fuel') THEN
    ALTER TABLE public.vehicles ADD COLUMN fuel integer DEFAULT 100;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'speed') THEN
    ALTER TABLE public.vehicles ADD COLUMN speed integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vehicles' AND column_name = 'mileage') THEN
    ALTER TABLE public.vehicles ADD COLUMN mileage integer DEFAULT 0;
  END IF;
END $$;

-- RPC: Import a single vehicle (called per row from the frontend Excel parser)
CREATE OR REPLACE FUNCTION public.import_vehicle(
  p_id text,
  p_status text DEFAULT 'Enroute to Yard',
  p_driver text DEFAULT '',
  p_driver_nrc text DEFAULT '',
  p_driver_phone text DEFAULT '',
  p_horse text DEFAULT '',
  p_trailer text DEFAULT '',
  p_last_maintenance text DEFAULT '',
  p_expected_date text DEFAULT '',
  p_comment text DEFAULT '',
  p_location text DEFAULT '',
  p_offload_location text DEFAULT '',
  p_fuel integer DEFAULT 100,
  p_speed integer DEFAULT 0,
  p_mileage integer DEFAULT 0
) RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  lm date;
  ed date;
BEGIN
  lm := NULLIF(p_last_maintenance, '')::date;
  ed := NULLIF(p_expected_date, '')::date;

  INSERT INTO public.vehicles (
    id, status, driver, driver_nrc, driver_phone,
    horse, trailer, last_maintenance, expected_date,
    comment, location, offload_location,
    fuel, speed, mileage,
    trips_made, offloads_materials
  ) VALUES (
    p_id, p_status, p_driver, p_driver_nrc, p_driver_phone,
    p_horse, p_trailer, lm, ed,
    p_comment, p_location, p_offload_location,
    p_fuel, p_speed, p_mileage,
    0, 0
  )
  ON CONFLICT (id) DO UPDATE SET
    status = EXCLUDED.status,
    driver = EXCLUDED.driver,
    driver_nrc = EXCLUDED.driver_nrc,
    driver_phone = EXCLUDED.driver_phone,
    horse = EXCLUDED.horse,
    trailer = EXCLUDED.trailer,
    last_maintenance = EXCLUDED.last_maintenance,
    expected_date = EXCLUDED.expected_date,
    comment = EXCLUDED.comment,
    location = EXCLUDED.location,
    offload_location = EXCLUDED.offload_location,
    fuel = EXCLUDED.fuel,
    speed = EXCLUDED.speed,
    mileage = EXCLUDED.mileage;

  RETURN 'OK';
END;
$$;

-- RPC: Bulk import vehicles from a JSON array
-- Pass an array of JSON objects matching the vehicles table columns
CREATE OR REPLACE FUNCTION public.import_vehicles_bulk(p_vehicles jsonb)
RETURNS TABLE(imported_row text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v RECORD;
  lm date;
  ed date;
BEGIN
  FOR v IN SELECT * FROM jsonb_to_recordset(p_vehicles) AS x(
    id text, status text, driver text, driver_nrc text, driver_phone text,
    horse text, trailer text, last_maintenance text, expected_date text,
    comment text, location text, offload_location text,
    fuel integer, speed integer, mileage integer
  )
  LOOP
    BEGIN
      lm := NULLIF(v.last_maintenance, '')::date;
      ed := NULLIF(v.expected_date, '')::date;

      INSERT INTO public.vehicles (
        id, status, driver, driver_nrc, driver_phone,
        horse, trailer, last_maintenance, expected_date,
        comment, location, offload_location,
        fuel, speed, mileage, trips_made, offloads_materials
      ) VALUES (
        v.id, COALESCE(v.status, 'Enroute to Yard'), COALESCE(v.driver, ''), COALESCE(v.driver_nrc, ''), COALESCE(v.driver_phone, ''),
        COALESCE(v.horse, ''), COALESCE(v.trailer, ''), lm, ed,
        COALESCE(v.comment, ''), COALESCE(v.location, ''), COALESCE(v.offload_location, ''),
        COALESCE(v.fuel, 100), COALESCE(v.speed, 0), COALESCE(v.mileage, 0),
        0, 0
      )
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        driver = EXCLUDED.driver,
        horse = EXCLUDED.horse,
        trailer = EXCLUDED.trailer,
        location = EXCLUDED.location,
        fuel = EXCLUDED.fuel,
        mileage = EXCLUDED.mileage;

      imported_row := v.id;
      status := 'imported';
      RETURN NEXT;
    EXCEPTION WHEN OTHERS THEN
      imported_row := v.id;
      status := 'error: ' || SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
END;
$$;

