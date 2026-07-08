-- ==============================================================================
-- RUN THIS IN SUPABASE DASHBOARD SQL EDITOR:
-- https://supabase.com/dashboard/project/dmhcpzyyzcztocglqksu/sql/new
-- ==============================================================================
-- Purpose: Update the valid_report_type check constraint on the reports table
-- to explicitly allow 'live_fleet' and 'hourly' reports as independent report types.
-- ==============================================================================

ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS valid_report_type;

ALTER TABLE public.reports 
  ADD CONSTRAINT valid_report_type 
  CHECK (report_type IN ('trucking', 'maintenance', 'fuel_shortages', 'weekly_summary', 'live_fleet', 'hourly'));

-- Verify constraint update
SELECT conname, pg_get_constraintdef(oid) 
FROM pg_constraint 
WHERE conrelid = 'public.reports'::regclass AND conname = 'valid_report_type';
