-- ============================================================================
-- EcoTrack: Smart Campus Waste Management System
-- Complete Supabase PostgreSQL Schema, RLS Policies, Triggers & Storage Setup
-- Run this entire script inside the Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Campus User',
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'staff', 'admin')),
  department TEXT NOT NULL DEFAULT 'Computer Science',
  phone TEXT DEFAULT '',
  eco_points INTEGER NOT NULL DEFAULT 0 CHECK (eco_points >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campus_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  building_type TEXT NOT NULL DEFAULT 'Academic',
  bin_capacity_kg INTEGER NOT NULL DEFAULT 100 CHECK (bin_capacity_kg > 0),
  location_hint TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.waste_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  zone_id UUID NOT NULL REFERENCES public.campus_zones(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  location_detail TEXT DEFAULT '',
  image_url TEXT NOT NULL,
  resolved_image_url TEXT,
  waste_category TEXT NOT NULL DEFAULT 'mixed'
    CHECK (waste_category IN ('plastic', 'organic', 'paper', 'ewaste', 'glass_metal', 'hazardous', 'mixed')),
  severity TEXT NOT NULL DEFAULT 'medium'
    CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'assigned', 'in_progress', 'resolved', 'rejected')),
  ai_confidence NUMERIC(5,2) NOT NULL DEFAULT 0,
  ai_summary TEXT DEFAULT '',
  ai_disposal_tip TEXT DEFAULT '',
  ai_source TEXT DEFAULT 'Local Visual Analyzer',
  resolution_notes TEXT DEFAULT '',
  points_awarded INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.report_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.waste_reports(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboard queries
CREATE INDEX IF NOT EXISTS idx_waste_reports_status ON public.waste_reports(status);
CREATE INDEX IF NOT EXISTS idx_waste_reports_zone ON public.waste_reports(zone_id);
CREATE INDEX IF NOT EXISTS idx_waste_reports_reporter ON public.waste_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_waste_reports_staff ON public.waste_reports(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_waste_reports_created_at ON public.waste_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_report_logs_report ON public.report_logs(report_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Security-definer role lookup avoids RLS recursion on profiles table
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Safe public aggregate stats for the landing page (exposes zero PII)
CREATE OR REPLACE FUNCTION public.get_public_campus_stats()
RETURNS JSON
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'total_reports', (SELECT COUNT(*) FROM public.waste_reports),
    'resolved_reports', (SELECT COUNT(*) FROM public.waste_reports WHERE status = 'resolved'),
    'active_zones', (SELECT COUNT(*) FROM public.campus_zones WHERE is_active = TRUE),
    'total_eco_points', COALESCE((SELECT SUM(eco_points) FROM public.profiles), 0)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_campus_stats() TO anon, authenticated;

-- Automatically create a profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_role TEXT;
  meta_name TEXT;
  meta_dept TEXT;
BEGIN
  meta_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');
  IF meta_role NOT IN ('student', 'staff', 'admin') THEN
    meta_role := 'student';
  END IF;

  meta_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1));
  meta_dept := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'department'), ''), 'General Campus');

  INSERT INTO public.profiles (id, full_name, email, role, department)
  VALUES (NEW.id, meta_name, NEW.email, meta_role, meta_dept)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Protect role and eco_points from unauthorized client self-escalation
CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();

  -- Allow internal trigger/SQL Editor (auth.uid() IS NULL) or admins to change role/points
  IF auth.uid() IS NOT NULL AND public.current_user_role() <> 'admin' THEN
    NEW.role := OLD.role;
    NEW.eco_points := OLD.eco_points;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_profile_update ON public.profiles;
CREATE TRIGGER before_profile_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- Automatically timestamp assignments and award eco-points upon resolution
CREATE OR REPLACE FUNCTION public.handle_report_lifecycle()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  reward_pts INTEGER;
BEGIN
  -- Auto-set assigned_at and transition pending -> assigned when staff is assigned
  IF NEW.assigned_staff_id IS NOT NULL
     AND (OLD.assigned_staff_id IS NULL OR NEW.assigned_staff_id <> OLD.assigned_staff_id) THEN
    NEW.assigned_at := COALESCE(NEW.assigned_at, NOW());
    IF NEW.status = 'pending' THEN
      NEW.status := 'assigned';
    END IF;
  END IF;

  -- Award eco-points exactly once when a report transitions to resolved
  IF NEW.status = 'resolved' AND OLD.status <> 'resolved' THEN
    NEW.resolved_at := COALESCE(NEW.resolved_at, NOW());

    reward_pts := CASE NEW.severity
      WHEN 'critical' THEN 40
      WHEN 'high' THEN 25
      WHEN 'medium' THEN 15
      ELSE 10
    END;

    IF COALESCE(NEW.points_awarded, 0) = 0 THEN
      NEW.points_awarded := reward_pts;
    END IF;

    UPDATE public.profiles
    SET eco_points = eco_points + NEW.points_awarded
    WHERE id = NEW.reporter_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS before_waste_report_update ON public.waste_reports;
CREATE TRIGGER before_waste_report_update
  BEFORE UPDATE ON public.waste_reports
  FOR EACH ROW EXECUTE FUNCTION public.handle_report_lifecycle();

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Users can update own profile or admin updates any" ON public.profiles;
CREATE POLICY "Users can update own profile or admin updates any"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.current_user_role() = 'admin')
  WITH CHECK (auth.uid() = id OR public.current_user_role() = 'admin');

-- CAMPUS ZONES policies
DROP POLICY IF EXISTS "Anyone can read active campus zones" ON public.campus_zones;
CREATE POLICY "Anyone can read active campus zones"
  ON public.campus_zones FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can insert campus zones" ON public.campus_zones;
CREATE POLICY "Admins can insert campus zones"
  ON public.campus_zones FOR INSERT
  TO authenticated
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update campus zones" ON public.campus_zones;
CREATE POLICY "Admins can update campus zones"
  ON public.campus_zones FOR UPDATE
  TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can delete campus zones" ON public.campus_zones;
CREATE POLICY "Admins can delete campus zones"
  ON public.campus_zones FOR DELETE
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- WASTE REPORTS policies
DROP POLICY IF EXISTS "Authenticated users can view campus reports" ON public.waste_reports;
CREATE POLICY "Authenticated users can view campus reports"
  ON public.waste_reports FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.waste_reports;
CREATE POLICY "Authenticated users can submit reports"
  ON public.waste_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Staff, admins, and pending reporters can update reports" ON public.waste_reports;
CREATE POLICY "Staff, admins, and pending reporters can update reports"
  ON public.waste_reports FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR public.current_user_role() = 'staff'
    OR (auth.uid() = reporter_id AND status = 'pending')
  )
  WITH CHECK (
    public.current_user_role() = 'admin'
    OR public.current_user_role() = 'staff'
    OR (auth.uid() = reporter_id AND status = 'pending')
  );

DROP POLICY IF EXISTS "Admins can delete reports" ON public.waste_reports;
CREATE POLICY "Admins can delete reports"
  ON public.waste_reports FOR DELETE
  TO authenticated
  USING (public.current_user_role() = 'admin');

-- REPORT LOGS policies
DROP POLICY IF EXISTS "Authenticated users can view report logs" ON public.report_logs;
CREATE POLICY "Authenticated users can view report logs"
  ON public.report_logs FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users can insert own log entries" ON public.report_logs;
CREATE POLICY "Authenticated users can insert own log entries"
  ON public.report_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = actor_id);

-- ----------------------------------------------------------------------------
-- 4. STORAGE BUCKET & POLICIES (waste-images)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('waste-images', 'waste-images', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DROP POLICY IF EXISTS "Public read access for waste images" ON storage.objects;
CREATE POLICY "Public read access for waste images"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'waste-images');

DROP POLICY IF EXISTS "Authenticated users can upload waste images" ON storage.objects;
CREATE POLICY "Authenticated users can upload waste images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'waste-images');

DROP POLICY IF EXISTS "Users can update own waste images" ON storage.objects;
CREATE POLICY "Users can update own waste images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'waste-images' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Admins and owners can delete waste images" ON storage.objects;
CREATE POLICY "Admins and owners can delete waste images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'waste-images'
    AND (auth.uid() = owner OR public.current_user_role() = 'admin')
  );

-- ----------------------------------------------------------------------------
-- 5. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'waste_reports'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.waste_reports;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 6. MASTER CAMPUS ZONES SEED (Physical Campus Locations, NOT Fake Stats)
-- ----------------------------------------------------------------------------

INSERT INTO public.campus_zones (name, code, building_type, bin_capacity_kg, location_hint)
VALUES
  ('Main Academic Block', 'BLK-A', 'Academic', 150, 'Ground floor corridor & main atrium'),
  ('Central Library & Study Hub', 'LIB-01', 'Academic', 100, 'Entrance plaza & reading wing'),
  ('Student Food Court & Canteen', 'FOOD-01', 'Dining', 250, 'Outdoor seating & tray return bay'),
  ('Innovation & Robotics Lab', 'LAB-04', 'Research', 120, 'West wing e-waste & makerspace bay'),
  ('Residential Hostel Quadrangle', 'HST-Q1', 'Residential', 220, 'Courtyard waste sorting station'),
  ('Sports Complex & Grounds', 'SPT-02', 'Recreation', 180, 'Pavilion walkway & hydration zone')
ON CONFLICT (code) DO NOTHING;
