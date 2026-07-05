-- Add gender and avatar_style columns to profiles table
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gender text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS avatar_style text DEFAULT NULL;
