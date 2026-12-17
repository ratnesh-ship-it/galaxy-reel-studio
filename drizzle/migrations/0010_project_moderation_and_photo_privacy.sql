ALTER TABLE public.projects ADD COLUMN admin_hidden boolean NOT NULL DEFAULT false;
GRANT UPDATE (admin_hidden) ON public.projects TO authenticated;

CREATE FUNCTION public.guard_project_admin_hidden() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.admin_hidden IS DISTINCT FROM OLD.admin_hidden AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can change this setting';
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.guard_project_admin_hidden() FROM public, anon, authenticated;
CREATE TRIGGER projects_guard_admin_hidden BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_admin_hidden();

CREATE OR REPLACE FUNCTION public.stamp_project_poster() RETURNS trigger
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
  NEW.admin_hidden := false;
  NEW.created_at := now();
  RETURN NEW;
END $$;

ALTER POLICY "Published projects are public" ON public.projects USING (is_published AND NOT admin_hidden);
ALTER POLICY "Members read projects" ON public.projects
  USING ((is_published AND NOT admin_hidden) OR owner_id = (select auth.uid()) OR (select public.is_admin()));
ALTER POLICY "Creators submit proposals" ON public.project_proposals
  WITH CHECK (
    creator_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id = (select auth.uid()) AND m.account_type = 'creator')
    AND EXISTS (SELECT 1 FROM public.projects pr WHERE pr.id = project_id AND pr.is_published AND NOT pr.admin_hidden)
  );
ALTER POLICY "Members create own profile" ON public.member_profiles
  WITH CHECK (user_id = (select auth.uid()) AND lower(contact_email) = lower(((select auth.jwt()) ->> 'email')));

CREATE INDEX projects_poster_photo_idx ON public.projects (poster_photo_path) WHERE poster_photo_path IS NOT NULL;
CREATE INDEX contests_banner_idx ON public.contests (banner_path) WHERE banner_path IS NOT NULL;

ALTER POLICY "public-media images are viewable" ON storage.objects
  USING (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] = 'posters' AND (
      (storage.foldername(name))[2] = (select auth.uid())::text
      OR EXISTS (SELECT 1 FROM public.projects pr WHERE pr.poster_photo_path = name AND pr.is_published AND NOT pr.admin_hidden)
    ))
    OR ((storage.foldername(name))[1] = 'contests' AND EXISTS (SELECT 1 FROM public.contests c WHERE c.banner_path = name AND c.is_published))
    OR (select public.is_admin())
  ));