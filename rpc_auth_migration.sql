-- Run this in Supabase SQL Editor
-- Adds password_hash column to profiles for database-backed auth

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add required v2 columns if they don't exist yet
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_status text DEFAULT 'PENDING';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS duty_status text DEFAULT 'OFF_DUTY';

-- Backfill contact_email for existing profiles using full_name
UPDATE public.profiles
SET contact_email = LOWER(REGEXP_REPLACE(full_name, '\s+', '.', 'g')) || '@kineticlabs.co'
WHERE contact_email IS NULL;

-- Ensure admin profile exists with the correct email and role
INSERT INTO public.profiles (full_name, department, system_role, status, contact_email, contact_phone, nrc, onboarding_status, duty_status)
VALUES ('Administrator', 'Management', 'ADMIN', 'ACTIVE', 'danielchembemandalo@gmail.com', '+260 97 0000000', '000000/00/0', 'APPROVED', 'ON_DUTY')
ON CONFLICT DO NOTHING;

-- Promote Daniel chembe to admin and set their email
UPDATE public.profiles
SET contact_email = 'danielchembemandalo@gmail.com', system_role = 'ADMIN'
WHERE full_name ILIKE '%daniel%chembe%' OR full_name = 'Administrator';

-- Set default password_hash for all profiles that have a contact_email
-- Default password is 'kinetic123' for non-admin users
UPDATE public.profiles
SET password_hash = encode(digest('kinetic123', 'sha256'), 'hex')
WHERE password_hash IS NULL AND contact_email IS NOT NULL AND contact_email != 'danielchembemandalo@gmail.com';

-- Set default password_hash for the admin user (password: DCMANDALO)
UPDATE public.profiles
SET password_hash = encode(digest('DCMANDALO', 'sha256'), 'hex')
WHERE contact_email = 'danielchembemandalo@gmail.com' AND password_hash IS NULL;

-- Ensure RLS is disabled for profiles (since we use app-layer auth)
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
GRANT ALL ON public.profiles TO anon;
