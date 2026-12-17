CREATE TABLE public.member_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  account_type text NOT NULL CHECK (account_type IN ('brand','creator')),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 120),
  role_title text CHECK (role_title IS NULL OR length(role_title) <= 120),
  photo_path text CHECK (photo_path IS NULL OR photo_path LIKE 'posters/' || user_id::text || '/%'),
  contact_email text NOT NULL CHECK (length(contact_email) BETWEEN 3 AND 255),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.member_profiles TO authenticated;
GRANT UPDATE (display_name, role_title, photo_path) ON public.member_profiles TO authenticated;
GRANT ALL ON public.member_profiles TO service_role;
ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own profile" ON public.member_profiles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Members create own profile" ON public.member_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND lower(contact_email) = lower((select auth.jwt() ->> 'email')));
CREATE POLICY "Members update own profile" ON public.member_profiles FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (length(title) BETWEEN 3 AND 140),
  category text NOT NULL CHECK (category IN ('AI Video','AI Film','AI Ad','Other')),
  description text NOT NULL CHECK (length(description) BETWEEN 1 AND 5000),
  budget text NOT NULL CHECK (length(budget) BETWEEN 1 AND 60),
  deadline date NOT NULL,
  duration_format text NOT NULL CHECK (length(duration_format) BETWEEN 1 AND 200),
  poster_name text NOT NULL DEFAULT '',
  poster_role text,
  poster_photo_path text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_owner_idx ON public.projects (owner_id, created_at DESC);
CREATE INDEX projects_published_idx ON public.projects (is_published, created_at DESC, id);
GRANT SELECT ON public.projects TO anon;
GRANT SELECT, INSERT, DELETE ON public.projects TO authenticated;
GRANT UPDATE (title, category, description, budget, deadline, duration_format, is_published) ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.stamp_project_poster() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.member_profiles;
BEGIN
  SELECT * INTO p FROM public.member_profiles WHERE user_id = auth.uid();
  IF NOT FOUND OR p.account_type <> 'brand' THEN
    RAISE EXCEPTION 'Only brand accounts can post projects';
  END IF;
  IF NEW.deadline < current_date THEN
    RAISE EXCEPTION 'Deadline must be today or later';
  END IF;
  NEW.owner_id := auth.uid();
  NEW.poster_name := p.display_name;
  NEW.poster_role := p.role_title;
  NEW.poster_photo_path := p.photo_path;
  NEW.is_published := true;
  NEW.created_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.stamp_project_poster() FROM public, anon, authenticated;
CREATE TRIGGER projects_stamp_poster BEFORE INSERT ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.stamp_project_poster();

CREATE FUNCTION public.sync_project_poster() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.projects SET poster_name = NEW.display_name, poster_role = NEW.role_title, poster_photo_path = NEW.photo_path
  WHERE owner_id = NEW.user_id;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.sync_project_poster() FROM public, anon, authenticated;
CREATE TRIGGER member_profiles_sync_projects AFTER UPDATE ON public.member_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_poster();

CREATE POLICY "Published projects are public" ON public.projects FOR SELECT TO anon USING (is_published);
CREATE POLICY "Members read projects" ON public.projects FOR SELECT TO authenticated
  USING (is_published OR owner_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Brands post projects" ON public.projects FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owners and admins update projects" ON public.projects FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) OR (select public.is_admin()))
  WITH CHECK (owner_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Owners and admins delete projects" ON public.projects FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()) OR (select public.is_admin()));

CREATE TABLE public.project_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL DEFAULT auth.uid(),
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 3000),
  portfolio_link text CHECK (portfolio_link IS NULL OR length(portfolio_link) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, creator_id)
);
CREATE INDEX project_proposals_creator_idx ON public.project_proposals (creator_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.project_proposals TO authenticated;
GRANT ALL ON public.project_proposals TO service_role;
ALTER TABLE public.project_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators and admins read proposals" ON public.project_proposals FOR SELECT TO authenticated
  USING (creator_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Creators submit proposals" ON public.project_proposals FOR INSERT TO authenticated
  WITH CHECK (
    creator_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id = (select auth.uid()) AND m.account_type = 'creator')
    AND EXISTS (SELECT 1 FROM public.projects pr WHERE pr.id = project_id AND pr.is_published)
  );
CREATE POLICY "Creators and admins delete proposals" ON public.project_proposals FOR DELETE TO authenticated
  USING (creator_id = (select auth.uid()) OR (select public.is_admin()));

CREATE TABLE public.contests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(title) BETWEEN 3 AND 160),
  brief text NOT NULL CHECK (length(brief) BETWEEN 1 AND 8000),
  prizes text NOT NULL CHECK (length(prizes) BETWEEN 1 AND 2000),
  registration_fee_usd numeric(8,2) NOT NULL DEFAULT 20 CHECK (registration_fee_usd >= 0),
  deadline timestamptz NOT NULL,
  video_length text NOT NULL CHECK (length(video_length) BETWEEN 1 AND 200),
  rules text NOT NULL CHECK (length(rules) BETWEEN 1 AND 8000),
  banner_path text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contests_published_idx ON public.contests (is_published, deadline, id);
GRANT SELECT ON public.contests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contests TO authenticated;
GRANT ALL ON public.contests TO service_role;
ALTER TABLE public.contests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published contests are public" ON public.contests FOR SELECT TO anon USING (is_published);
CREATE POLICY "Members read contests" ON public.contests FOR SELECT TO authenticated
  USING (is_published OR (select public.is_admin()));
CREATE POLICY "Admins create contests" ON public.contests FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "Admins update contests" ON public.contests FOR UPDATE TO authenticated
  USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()));
CREATE POLICY "Admins delete contests" ON public.contests FOR DELETE TO authenticated USING ((select public.is_admin()));

CREATE POLICY "public-media images are viewable" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'public-media');
CREATE POLICY "public-media owners and admins upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] = 'posters' AND (storage.foldername(name))[2] = (select auth.uid())::text)
    OR ((storage.foldername(name))[1] = 'contests' AND (select public.is_admin()))
  ));
CREATE POLICY "public-media owners and admins remove" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] = 'posters' AND (storage.foldername(name))[2] = (select auth.uid())::text)
    OR ((storage.foldername(name))[1] = 'contests' AND (select public.is_admin()))
  ));