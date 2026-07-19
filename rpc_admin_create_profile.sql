-- Run this in Supabase SQL Editor
-- SECURITY DEFINER bypasses RLS so admin can create/update profiles without Supabase Auth session
CREATE OR REPLACE FUNCTION public.admin_upsert_profile(
  p_id uuid DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_department text DEFAULT NULL,
  p_system_role text DEFAULT 'OFFICER',
  p_status text DEFAULT 'ACTIVE',
  p_contact_phone text DEFAULT NULL,
  p_contact_email text DEFAULT NULL,
  p_nrc text DEFAULT NULL,
  p_gender text DEFAULT NULL,
  p_avatar_style text DEFAULT NULL,
  p_password_hash text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_id IS NOT NULL THEN
    UPDATE public.profiles SET
      full_name = COALESCE(p_full_name, full_name),
      department = COALESCE(p_department, department),
      system_role = COALESCE(p_system_role, system_role),
      status = COALESCE(p_status, status),
      contact_phone = COALESCE(p_contact_phone, contact_phone),
      contact_email = COALESCE(p_contact_email, contact_email),
      nrc = COALESCE(p_nrc, nrc),
      gender = COALESCE(p_gender, gender),
      avatar_style = COALESCE(p_avatar_style, avatar_style),
      password_hash = COALESCE(p_password_hash, password_hash)
    WHERE id = p_id;
    v_id := p_id;
  ELSE
    INSERT INTO public.profiles (
      full_name, department, system_role, status,
      contact_phone, contact_email, nrc,
      gender, avatar_style, password_hash,
      onboarding_status, duty_status
    ) VALUES (
      p_full_name, COALESCE(p_department, 'Trucking'), COALESCE(p_system_role, 'OFFICER'), COALESCE(p_status, 'ACTIVE'),
      p_contact_phone, p_contact_email, p_nrc,
      p_gender, p_avatar_style, p_password_hash,
      'PENDING', 'OFF_DUTY'
    )
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$;

-- Grant execute to anon and authenticated roles (specifying argument types)
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, text, text, text, text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, text, text, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_profile(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.profiles WHERE id = p_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_profile(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_profile(uuid) TO authenticated;
