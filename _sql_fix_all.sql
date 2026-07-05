-- =====================================================
-- RUN THIS IN SUPABASE DASHBOARD SQL EDITOR
-- https://supabase.com/dashboard/project/dmhcpzyyzcztocglqksu/sql/new
-- =====================================================

-- 1. Disable RLS on vehicles table so anyone can insert/select
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;

-- 2. Fix column type mismatch: last_maintenance and expected_date are DATE but RPC passes TEXT
ALTER TABLE public.vehicles ALTER COLUMN last_maintenance TYPE text USING last_maintenance::text;
ALTER TABLE public.vehicles ALTER COLUMN expected_date TYPE text USING expected_date::text;

-- 3. Grant anon role full access to all tables (needed for the app's REST API calls)
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO anon;

-- 4. Also grant to authenticated role
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- 5. Fix import_vehicle RPC to accept text for date fields
CREATE OR REPLACE FUNCTION public.import_vehicle(
    p_vehicle_id text,
    p_horse_no text,
    p_trailer_no text,
    p_status text DEFAULT 'Inactive'::text,
    p_location text DEFAULT ''::text,
    p_driver text DEFAULT ''::text,
    p_last_maintenance text DEFAULT ''::text,
    p_expected_date text DEFAULT ''::text,
    p_notes text DEFAULT ''::text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result json;
BEGIN
    INSERT INTO public.vehicles (
        vehicle_id, horse_no, trailer_no, status, location,
        driver, last_maintenance, expected_date, notes
    ) VALUES (
        p_vehicle_id, p_horse_no, p_trailer_no, p_status, p_location,
        p_driver, p_last_maintenance, p_expected_date, p_notes
    )
    ON CONFLICT (vehicle_id) DO UPDATE SET
        horse_no = EXCLUDED.horse_no,
        trailer_no = EXCLUDED.trailer_no,
        status = EXCLUDED.status,
        location = EXCLUDED.location,
        driver = EXCLUDED.driver,
        last_maintenance = EXCLUDED.last_maintenance,
        expected_date = EXCLUDED.expected_date,
        notes = EXCLUDED.notes;
    
    SELECT json_build_object('success', true, 'vehicle_id', p_vehicle_id) INTO v_result;
    RETURN v_result;
EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- 6. Verify fix worked
SELECT column_name, data_type FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'vehicles' 
ORDER BY ordinal_position;

-- 7. Check table is empty (should show 0 rows)
SELECT COUNT(*) FROM public.vehicles;
