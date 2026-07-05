-- Run this in Supabase SQL Editor
-- SECURITY DEFINER bypasses RLS so new users can create their own profile
CREATE OR REPLACE FUNCTION public.create_profile_for_signup(
  p_auth_user_id uuid,
  p_full_name text,
  p_department text,
  p_contact_phone text,
  p_nrc text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    auth_user_id, full_name, department, system_role, status,
    contact_phone, nrc, onboarding_status, duty_status
  ) VALUES (
    p_auth_user_id, p_full_name, p_department, 'DRIVER', 'ACTIVE',
    p_contact_phone, p_nrc, 'PENDING', 'OFF_DUTY'
  );
END;
$$;
