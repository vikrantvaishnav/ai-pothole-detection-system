-- PotholeFix Pro database schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login_at TIMESTAMP WITHOUT TIME ZONE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.potholes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  title TEXT NOT NULL,
  description TEXT,
  latitude NUMERIC NOT NULL,
  longitude NUMERIC NOT NULL,
  severity TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'reported',
  image_url TEXT,
  image_before_repair_url TEXT,
  image_after_repair_url TEXT,
  ai_size_width NUMERIC,
  ai_size_height NUMERIC,
  ai_depth NUMERIC,
  ai_road_type TEXT,
  ai_confidence NUMERIC,
  ai_result_json JSONB,
  complaint_text TEXT,
  ticket_id TEXT,
  estimated_cost NUMERIC,
  repair_verified BOOLEAN DEFAULT FALSE,
  verification_confidence NUMERIC,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  fixed_at TIMESTAMP WITHOUT TIME ZONE,
  road_type TEXT,
  pothole_size TEXT,
  depth_estimate TEXT,
  confidence_level TEXT,
  cost_estimate NUMERIC,
  complaint_status TEXT DEFAULT 'reported',
  complaint_id TEXT,
  ghmc_notified BOOLEAN DEFAULT FALSE,
  after_repair_photo_url TEXT,
  reporter_name TEXT,
  reporter_email TEXT,
  reporter_phone TEXT,
  is_public_submission BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pothole_id UUID REFERENCES public.potholes(id) ON DELETE CASCADE,
  complaint_id TEXT,
  complaint_text TEXT,
  complaint_date TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  ghmc_notified BOOLEAN DEFAULT FALSE,
  ghmc_notification_date TIMESTAMP WITHOUT TIME ZONE,
  status TEXT DEFAULT 'reported',
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.pothole_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pothole_id UUID REFERENCES public.potholes(id) ON DELETE CASCADE,
  status TEXT,
  notes TEXT,
  assigned_to TEXT,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID,
  action TEXT,
  target_pothole_id UUID REFERENCES public.potholes(id) ON DELETE SET NULL,
  changes JSONB,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_potholes_ticket_id
  ON public.potholes(ticket_id)
  WHERE ticket_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_potholes_complaint_id
  ON public.potholes(complaint_id)
  WHERE complaint_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_complaint_id
  ON public.complaints(complaint_id)
  WHERE complaint_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_potholes_status
  ON public.potholes(status);

CREATE INDEX IF NOT EXISTS idx_potholes_severity
  ON public.potholes(severity);

CREATE INDEX IF NOT EXISTS idx_potholes_created_at
  ON public.potholes(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_potholes_coordinates
  ON public.potholes(latitude, longitude);

CREATE INDEX IF NOT EXISTS idx_pothole_updates_pothole_id
  ON public.pothole_updates(pothole_id);

CREATE INDEX IF NOT EXISTS idx_complaints_pothole_id
  ON public.complaints(pothole_id);

CREATE INDEX IF NOT EXISTS idx_complaints_status
  ON public.complaints(status);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at
  ON public.admin_logs(created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email
  ON public.admin_users(LOWER(email));

DROP TRIGGER IF EXISTS set_users_updated_at ON public.users;
CREATE TRIGGER set_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER set_admin_users_updated_at
BEFORE UPDATE ON public.admin_users
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_potholes_updated_at ON public.potholes;
CREATE TRIGGER set_potholes_updated_at
BEFORE UPDATE ON public.potholes
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_complaints_updated_at ON public.complaints;
CREATE TRIGGER set_complaints_updated_at
BEFORE UPDATE ON public.complaints
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.potholes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pothole_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own
  ON public.users
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS users_insert_own ON public.users;
CREATE POLICY users_insert_own
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS potholes_select_all ON public.potholes;
CREATE POLICY potholes_select_all
  ON public.potholes
  FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS potholes_insert_reporters ON public.potholes;
CREATE POLICY potholes_insert_reporters
  ON public.potholes
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    OR is_public_submission = TRUE
  );

DROP POLICY IF EXISTS potholes_update_reporters ON public.potholes;
CREATE POLICY potholes_update_reporters
  ON public.potholes
  FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS complaints_select_all ON public.complaints;
CREATE POLICY complaints_select_all
  ON public.complaints
  FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS complaints_insert_public ON public.complaints;
CREATE POLICY complaints_insert_public
  ON public.complaints
  FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS pothole_updates_select_all ON public.pothole_updates;
CREATE POLICY pothole_updates_select_all
  ON public.pothole_updates
  FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS pothole_updates_insert_authenticated ON public.pothole_updates;
CREATE POLICY pothole_updates_insert_authenticated
  ON public.pothole_updates
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS admin_logs_select_authenticated ON public.admin_logs;
CREATE POLICY admin_logs_select_authenticated
  ON public.admin_logs
  FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS admin_logs_insert_authenticated ON public.admin_logs;
CREATE POLICY admin_logs_insert_authenticated
  ON public.admin_logs
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
