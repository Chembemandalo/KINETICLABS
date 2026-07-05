-- Run this in Supabase SQL Editor
-- Adds proper columns for Excel import fields on the drivers table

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
