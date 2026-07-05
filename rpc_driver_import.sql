-- ============================================================
-- DRIVER IMPORT SCHEMA & RPC
-- Run this in your Supabase SQL Editor
-- Ensures the bulk drivers import function exists and disables RLS on drivers
-- ============================================================

-- 1. Disable RLS on public.drivers table (for normal UI operations)
ALTER TABLE public.drivers DISABLE ROW LEVEL SECURITY;

-- 2. Define the bulk drivers import function (handles duplicate resolution by full_name or nrc)
CREATE OR REPLACE FUNCTION public.import_drivers_bulk(p_drivers jsonb)
RETURNS TABLE(imported_row text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v RECORD;
  d_id uuid;
BEGIN
  FOR v IN SELECT * FROM jsonb_to_recordset(p_drivers) AS x(
    full_name text, phone text, nrc text, fleet text, horse_no text,
    chassis_number text, trailer_no text, trailer_chassis text,
    emergency_contact text, emergency_phone text, belly_tank text,
    passport_number text, passport_issue text, passport_expiry text,
    license_number text, license_class text, license_expiry text,
    psv_category text, psv_expiry text, toll_card text, remarks text
  )
  LOOP
    BEGIN
      -- Try to find an existing driver by nrc first, then by full_name
      d_id := NULL;
      IF v.nrc IS NOT NULL AND v.nrc != '' THEN
        SELECT id INTO d_id FROM public.drivers WHERE nrc = v.nrc LIMIT 1;
      END IF;
      
      IF d_id IS NULL AND v.full_name IS NOT NULL AND v.full_name != '' THEN
        SELECT id INTO d_id FROM public.drivers WHERE LOWER(full_name) = LOWER(v.full_name) LIMIT 1;
      END IF;

      IF d_id IS NOT NULL THEN
        UPDATE public.drivers SET
          phone = COALESCE(v.phone, phone),
          nrc = COALESCE(v.nrc, nrc),
          fleet = COALESCE(v.fleet, fleet),
          horse_no = COALESCE(v.horse_no, horse_no),
          chassis_number = COALESCE(v.chassis_number, chassis_number),
          trailer_no = COALESCE(v.trailer_no, trailer_no),
          trailer_chassis = COALESCE(v.trailer_chassis, trailer_chassis),
          emergency_contact = COALESCE(v.emergency_contact, emergency_contact),
          emergency_phone = COALESCE(v.emergency_phone, emergency_phone),
          belly_tank = COALESCE(v.belly_tank, belly_tank),
          passport_number = COALESCE(v.passport_number, passport_number),
          passport_issue = COALESCE(v.passport_issue, passport_issue),
          passport_expiry = COALESCE(v.passport_expiry, passport_expiry),
          license_number = COALESCE(v.license_number, license_number),
          license_class = COALESCE(v.license_class, license_class),
          license_expiry = COALESCE(v.license_expiry, license_expiry),
          psv_category = COALESCE(v.psv_category, psv_category),
          psv_expiry = COALESCE(v.psv_expiry, psv_expiry),
          toll_card = COALESCE(v.toll_card, toll_card),
          remarks = COALESCE(v.remarks, remarks),
          updated_at = timezone('utc'::text, now())
        WHERE id = d_id;
      ELSE
        INSERT INTO public.drivers (
          full_name, phone, nrc, fleet, horse_no, chassis_number, trailer_no, trailer_chassis,
          emergency_contact, emergency_phone, belly_tank, passport_number, passport_issue,
          passport_expiry, license_number, license_class, license_expiry, psv_category,
          psv_expiry, toll_card, remarks
        ) VALUES (
          v.full_name, v.phone, v.nrc, v.fleet, v.horse_no, v.chassis_number, v.trailer_no, v.trailer_chassis,
          v.emergency_contact, v.emergency_phone, v.belly_tank, v.passport_number, v.passport_issue,
          v.passport_expiry, v.license_number, v.license_class, v.license_expiry, v.psv_category,
          v.psv_expiry, v.toll_card, v.remarks
        );
      END IF;

      imported_row := v.full_name;
      status := 'imported';
      RETURN NEXT;
    EXCEPTION WHEN OTHERS THEN
      imported_row := COALESCE(v.full_name, 'Unknown');
      status := 'error: ' || SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
END;
$$;

-- 3. Grant execution permissions
GRANT EXECUTE ON FUNCTION public.import_drivers_bulk(p_drivers jsonb) TO anon;
GRANT EXECUTE ON FUNCTION public.import_drivers_bulk(p_drivers jsonb) TO authenticated;
