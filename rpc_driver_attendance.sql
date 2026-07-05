-- Driver Attendance Register
CREATE TABLE IF NOT EXISTS public.driver_attendance (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  date date NOT NULL,
  is_present boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(driver_id, date)
);

GRANT ALL ON public.driver_attendance TO anon;
