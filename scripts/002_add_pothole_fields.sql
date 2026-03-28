-- Sync an older project schema to the current Supabase tables.
-- Safe to run on an existing database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

ALTER TABLE IF EXISTS public.potholes
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS road_type TEXT,
  ADD COLUMN IF NOT EXISTS pothole_size TEXT,
  ADD COLUMN IF NOT EXISTS depth_estimate TEXT,
  ADD COLUMN IF NOT EXISTS confidence_level TEXT,
  ADD COLUMN IF NOT EXISTS cost_estimate NUMERIC,
  ADD COLUMN IF NOT EXISTS complaint_status TEXT DEFAULT 'reported',
  ADD COLUMN IF NOT EXISTS complaint_id TEXT,
  ADD COLUMN IF NOT EXISTS ticket_id TEXT,
  ADD COLUMN IF NOT EXISTS ghmc_notified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS image_before_repair_url TEXT,
  ADD COLUMN IF NOT EXISTS image_after_repair_url TEXT,
  ADD COLUMN IF NOT EXISTS after_repair_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS reporter_name TEXT,
  ADD COLUMN IF NOT EXISTS reporter_email TEXT,
  ADD COLUMN IF NOT EXISTS reporter_phone TEXT,
  ADD COLUMN IF NOT EXISTS is_public_submission BOOLEAN DEFAULT FALSE;

ALTER TABLE IF EXISTS public.potholes
  ALTER COLUMN status SET DEFAULT 'reported';

ALTER TABLE IF EXISTS public.potholes
  ALTER COLUMN complaint_status SET DEFAULT 'reported';

ALTER TABLE IF EXISTS public.pothole_updates
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS assigned_to TEXT;

ALTER TABLE IF EXISTS public.pothole_updates
  ALTER COLUMN status SET DEFAULT 'reported';

ALTER TABLE IF EXISTS public.admin_logs
  ADD COLUMN IF NOT EXISTS changes JSONB;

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

ALTER TABLE IF EXISTS public.complaints
  ALTER COLUMN status SET DEFAULT 'reported';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'potholes'
      AND column_name = 'size'
  ) THEN
    EXECUTE '
      UPDATE public.potholes
      SET pothole_size = COALESCE(pothole_size, size)
      WHERE size IS NOT NULL
    ';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'potholes'
      AND column_name = 'depth'
  ) THEN
    EXECUTE '
      UPDATE public.potholes
      SET depth_estimate = COALESCE(depth_estimate, depth)
      WHERE depth IS NOT NULL
    ';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'potholes'
      AND column_name = 'confidence'
  ) THEN
    EXECUTE '
      UPDATE public.potholes
      SET confidence_level = COALESCE(confidence_level, confidence)
      WHERE confidence IS NOT NULL
    ';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'potholes'
      AND column_name = 'photo_url'
  ) THEN
    EXECUTE '
      UPDATE public.potholes
      SET image_url = COALESCE(image_url, photo_url),
          image_before_repair_url = COALESCE(image_before_repair_url, photo_url)
      WHERE photo_url IS NOT NULL
    ';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'pothole_updates'
      AND column_name = 'update_text'
  ) THEN
    EXECUTE '
      UPDATE public.pothole_updates
      SET notes = COALESCE(notes, update_text)
      WHERE update_text IS NOT NULL
    ';
  END IF;
END;
$$;

UPDATE public.potholes
SET title = COALESCE(
  title,
  description,
  UPPER(COALESCE(severity, 'medium')) || ' pothole report'
)
WHERE title IS NULL;

UPDATE public.potholes
SET status = CASE
  WHEN LOWER(COALESCE(status, 'reported')) IN ('submitted', 'active') THEN 'reported'
  WHEN LOWER(status) = 'assigned' THEN 'acknowledged'
  WHEN LOWER(status) = 'fixed' THEN 'resolved'
  ELSE LOWER(COALESCE(status, 'reported'))
END;

UPDATE public.pothole_updates
SET status = CASE
  WHEN LOWER(COALESCE(status, 'reported')) IN ('submitted', 'active') THEN 'reported'
  WHEN LOWER(status) = 'assigned' THEN 'acknowledged'
  WHEN LOWER(status) = 'fixed' THEN 'resolved'
  ELSE LOWER(COALESCE(status, 'reported'))
END;

UPDATE public.complaints
SET status = CASE
  WHEN LOWER(COALESCE(status, 'reported')) IN ('submitted', 'active') THEN 'reported'
  WHEN LOWER(status) = 'assigned' THEN 'acknowledged'
  WHEN LOWER(status) = 'fixed' THEN 'resolved'
  ELSE LOWER(COALESCE(status, 'reported'))
END;

UPDATE public.potholes
SET complaint_status = CASE
  WHEN complaint_status IS NULL THEN COALESCE(status, 'reported')
  WHEN LOWER(complaint_status) IN ('pending', 'submitted', 'active') THEN 'reported'
  WHEN LOWER(complaint_status) = 'assigned' THEN 'acknowledged'
  WHEN LOWER(complaint_status) = 'fixed' THEN 'resolved'
  ELSE LOWER(complaint_status)
END;

ALTER TABLE IF EXISTS public.potholes
  DROP CONSTRAINT IF EXISTS potholes_status_check;

ALTER TABLE IF EXISTS public.potholes
  ADD CONSTRAINT potholes_status_check
  CHECK (status IN ('reported', 'acknowledged', 'in_progress', 'resolved'));

ALTER TABLE IF EXISTS public.potholes
  DROP CONSTRAINT IF EXISTS potholes_complaint_status_check;

ALTER TABLE IF EXISTS public.potholes
  ADD CONSTRAINT potholes_complaint_status_check
  CHECK (
    complaint_status IS NULL OR
    complaint_status IN ('reported', 'acknowledged', 'in_progress', 'resolved')
  );

ALTER TABLE IF EXISTS public.complaints
  DROP CONSTRAINT IF EXISTS complaints_status_check;

ALTER TABLE IF EXISTS public.complaints
  ADD CONSTRAINT complaints_status_check
  CHECK (status IN ('reported', 'acknowledged', 'in_progress', 'resolved'));

ALTER TABLE IF EXISTS public.pothole_updates
  DROP CONSTRAINT IF EXISTS pothole_updates_status_check;

ALTER TABLE IF EXISTS public.pothole_updates
  ADD CONSTRAINT pothole_updates_status_check
  CHECK (status IN ('reported', 'acknowledged', 'in_progress', 'resolved'));

UPDATE public.potholes
SET ticket_id = COALESCE(
      ticket_id,
      'PHC-' || TO_CHAR(COALESCE(created_at, CURRENT_TIMESTAMP), 'YYYYMMDD') || '-' ||
      UPPER(SUBSTRING(REPLACE(id::TEXT, '-', '') FROM 1 FOR 6))
    ),
    complaint_id = COALESCE(
      complaint_id,
      ticket_id,
      'PHC-' || TO_CHAR(COALESCE(created_at, CURRENT_TIMESTAMP), 'YYYYMMDD') || '-' ||
      UPPER(SUBSTRING(REPLACE(id::TEXT, '-', '') FROM 1 FOR 6))
    ),
    complaint_status = COALESCE(complaint_status, status, 'reported')
WHERE ticket_id IS NULL OR complaint_id IS NULL OR complaint_status IS NULL;

INSERT INTO public.complaints (
  pothole_id,
  complaint_id,
  complaint_text,
  complaint_date,
  ghmc_notified,
  status,
  created_at,
  updated_at
)
SELECT
  potholes.id,
  potholes.complaint_id,
  COALESCE(potholes.complaint_text, potholes.description, potholes.title),
  COALESCE(potholes.created_at, CURRENT_TIMESTAMP),
  COALESCE(potholes.ghmc_notified, FALSE),
  COALESCE(potholes.complaint_status, potholes.status, 'reported'),
  COALESCE(potholes.created_at, CURRENT_TIMESTAMP),
  COALESCE(potholes.updated_at, CURRENT_TIMESTAMP)
FROM public.potholes AS potholes
WHERE potholes.complaint_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.complaints AS complaints
    WHERE complaints.complaint_id = potholes.complaint_id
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

CREATE INDEX IF NOT EXISTS idx_pothole_updates_pothole_id
  ON public.pothole_updates(pothole_id);

CREATE INDEX IF NOT EXISTS idx_complaints_pothole_id
  ON public.complaints(pothole_id);

CREATE INDEX IF NOT EXISTS idx_complaints_status
  ON public.complaints(status);
