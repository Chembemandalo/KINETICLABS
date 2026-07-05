-- SQL Script to create the `profiles` table for Admin panel CRUD operations

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name text NOT NULL,
  department text NOT NULL,
  system_role text NOT NULL,
  status text DEFAULT 'ACTIVE',
  contact_phone text,
  contact_email text,
  nrc text,
  gender text,
  avatar_style text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
