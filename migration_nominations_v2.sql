-- ============================================================
-- KINETIC LABS NOMINATION TABLE EXTENSION MIGRATION
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/dmhcpzyyzcztocglqksu/sql/new
-- ============================================================

ALTER TABLE public.nominations 
  ADD COLUMN IF NOT EXISTS date text,
  ADD COLUMN IF NOT EXISTS nrc_no text,
  ADD COLUMN IF NOT EXISTS tonnage text,
  ADD COLUMN IF NOT EXISTS customer text,
  ADD COLUMN IF NOT EXISTS district text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS mileage text,
  ADD COLUMN IF NOT EXISTS so_date text,
  ADD COLUMN IF NOT EXISTS sales_order_1 text,
  ADD COLUMN IF NOT EXISTS fuel_ltrs_1 text,
  ADD COLUMN IF NOT EXISTS cash_1 text,
  ADD COLUMN IF NOT EXISTS sales_order_2 text,
  ADD COLUMN IF NOT EXISTS fuel_ltrs_2 text,
  ADD COLUMN IF NOT EXISTS cash_2 text;

-- Verify columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'nominations' AND table_schema = 'public';
