-- =====================================================
-- RUN THIS IN SUPABASE DASHBOARD SQL EDITOR:
-- https://supabase.com/dashboard/project/dmhcpzyyzcztocglqksu/sql/new
-- =====================================================

-- 1. Fix RPC function to cast text to date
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
    fuel, speed, mileage, trips_made, offloads_materials
  ) VALUES (
    p_id, p_status, p_driver, p_driver_nrc, p_driver_phone,
    p_horse, p_trailer, lm, ed,
    p_comment, p_location, p_offload_location,
    p_fuel, p_speed, p_mileage, 0, 0
  )
  ON CONFLICT (id) DO UPDATE SET
    status = EXCLUDED.status, driver = EXCLUDED.driver,
    driver_nrc = EXCLUDED.driver_nrc, driver_phone = EXCLUDED.driver_phone,
    horse = EXCLUDED.horse, trailer = EXCLUDED.trailer,
    last_maintenance = EXCLUDED.last_maintenance,
    expected_date = EXCLUDED.expected_date, comment = EXCLUDED.comment,
    location = EXCLUDED.location, offload_location = EXCLUDED.offload_location,
    fuel = EXCLUDED.fuel, speed = EXCLUDED.speed, mileage = EXCLUDED.mileage;
  RETURN 'OK';
END;
$$;

-- 2. Grant execute permission to anon
GRANT EXECUTE ON FUNCTION public.import_vehicle TO anon;

-- 3. Verify it works
SELECT public.import_vehicle(
  'TEST01', 'Active', 'Test Driver', '', '', 'HORSE-TEST', 'TRLR-TEST',
  '2024-01-15', '2024-06-20', '', 'Yard', '', 100, 0, 0
);

-- 4. Clean up test row
DELETE FROM public.vehicles WHERE id = 'TEST01';
