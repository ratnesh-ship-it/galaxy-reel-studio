ALTER TABLE public.member_profiles ADD COLUMN skills text[] NOT NULL DEFAULT '{}' CHECK (cardinality(skills) <= 20);
GRANT UPDATE (skills) ON public.member_profiles TO authenticated;

ALTER TABLE public.projects ADD COLUMN status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','In Progress','Closed'));
ALTER TABLE public.projects ADD COLUMN reference_links text CHECK (reference_links IS NULL OR length(reference_links) <= 2000);
ALTER TABLE public.projects ADD COLUMN reference_files text[] NOT NULL DEFAULT '{}' CHECK (cardinality(reference_files) <= 5);
GRANT UPDATE (status, reference_links, reference_files) ON public.projects TO authenticated;
CREATE INDEX projects_reference_files_idx ON public.projects USING gin (reference_files);

CREATE FUNCTION public.check_project_references() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY NEW.reference_files LOOP
    IF f NOT LIKE 'references/' || NEW.owner_id::text || '/%' THEN
      RAISE EXCEPTION 'Invalid reference file';
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.check_project_references() FROM public, anon, authenticated;
CREATE TRIGGER projects_validate_references BEFORE INSERT OR UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.check_project_references();

ALTER TABLE public.project_proposals ADD COLUMN status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Shortlisted','Accepted','Rejected'));
ALTER POLICY "Creators submit proposals" ON public.project_proposals
  WITH CHECK (
    creator_id = (select auth.uid())
    AND status = 'Pending'
    AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id = (select auth.uid()) AND m.account_type = 'creator')
    AND EXISTS (SELECT 1 FROM public.projects pr WHERE pr.id = project_id AND pr.is_published AND NOT pr.admin_hidden AND pr.status = 'Open')
  );

CREATE FUNCTION public.creator_code(uid uuid) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT 'CR-' || upper(substr(md5(uid::text), 1, 6)) $$;

CREATE TABLE public.portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 140),
  category text NOT NULL CHECK (length(category) BETWEEN 1 AND 60),
  tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 10),
  link text CHECK (link IS NULL OR length(link) <= 500),
  media_path text CHECK (media_path IS NULL OR media_path LIKE creator_id::text || '/%'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (link IS NOT NULL OR media_path IS NOT NULL)
);
CREATE INDEX portfolio_items_creator_idx ON public.portfolio_items (creator_id, created_at DESC);
REVOKE ALL ON public.portfolio_items FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.portfolio_items TO authenticated;
GRANT UPDATE (title, category, tags, link) ON public.portfolio_items TO authenticated;
GRANT ALL ON public.portfolio_items TO service_role;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators and admins read portfolio" ON public.portfolio_items FOR SELECT TO authenticated
  USING (creator_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Creators add portfolio" ON public.portfolio_items FOR INSERT TO authenticated
  WITH CHECK (creator_id = (select auth.uid())
    AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id = (select auth.uid()) AND m.account_type = 'creator'));
CREATE POLICY "Creators edit portfolio" ON public.portfolio_items FOR UPDATE TO authenticated
  USING (creator_id = (select auth.uid())) WITH CHECK (creator_id = (select auth.uid()));
CREATE POLICY "Creators and admins delete portfolio" ON public.portfolio_items FOR DELETE TO authenticated
  USING (creator_id = (select auth.uid()) OR (select public.is_admin()));

CREATE FUNCTION public.brand_proposals() RETURNS TABLE (id uuid, project_id uuid, project_title text, message text, portfolio_link text, status text, created_at timestamptz, creator_code text, creator_skills text[], portfolio jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pp.id, pp.project_id, pr.title, pp.message, pp.portfolio_link, pp.status, pp.created_at,
    public.creator_code(pp.creator_id), coalesce(m.skills, '{}'),
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', pi.id, 'title', pi.title, 'category', pi.category, 'tags', pi.tags, 'link', pi.link, 'media_path', pi.media_path) ORDER BY pi.created_at DESC)
      FROM (SELECT * FROM public.portfolio_items x WHERE x.creator_id = pp.creator_id ORDER BY x.created_at DESC LIMIT 12) pi), '[]'::jsonb)
  FROM public.project_proposals pp
  JOIN public.projects pr ON pr.id = pp.project_id
  LEFT JOIN public.member_profiles m ON m.user_id = pp.creator_id
  WHERE pr.owner_id = auth.uid()
  ORDER BY pp.created_at DESC, pp.id
  LIMIT 500
$$;
REVOKE EXECUTE ON FUNCTION public.brand_proposals() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.brand_proposals() TO authenticated, service_role;

CREATE FUNCTION public.set_proposal_status(p_id uuid, p_status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_status NOT IN ('Pending','Shortlisted','Accepted','Rejected') THEN
    RAISE EXCEPTION 'Unknown status';
  END IF;
  UPDATE public.project_proposals pp SET status = p_status
  FROM public.projects pr
  WHERE pp.id = p_id AND pr.id = pp.project_id AND pr.owner_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Proposal not found';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_proposal_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_proposal_status(uuid, text) TO authenticated, service_role;

CREATE FUNCTION public.brand_can_view_creator(creator text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.project_proposals pp JOIN public.projects pr ON pr.id = pp.project_id
    WHERE pr.owner_id = auth.uid() AND pp.creator_id::text = creator)
$$;
REVOKE EXECUTE ON FUNCTION public.brand_can_view_creator(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.brand_can_view_creator(text) TO authenticated, service_role;

CREATE FUNCTION public.my_conversation_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pp.id FROM public.project_proposals pp JOIN public.projects pr ON pr.id = pp.project_id
  WHERE pp.status IN ('Shortlisted','Accepted') AND (pp.creator_id = auth.uid() OR pr.owner_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.my_conversation_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_conversation_ids() TO authenticated, service_role;

CREATE TABLE public.proposal_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.project_proposals(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX proposal_messages_thread_idx ON public.proposal_messages (proposal_id, created_at, id);
REVOKE ALL ON public.proposal_messages FROM anon, authenticated;
GRANT SELECT, INSERT ON public.proposal_messages TO authenticated;
GRANT ALL ON public.proposal_messages TO service_role;
ALTER TABLE public.proposal_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Participants and admins read messages" ON public.proposal_messages FOR SELECT TO authenticated
  USING (proposal_id IN (SELECT public.my_conversation_ids()) OR (select public.is_admin()));
CREATE POLICY "Participants send messages" ON public.proposal_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = (select auth.uid()) AND proposal_id IN (SELECT public.my_conversation_ids()));

CREATE TABLE public.contest_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id uuid NOT NULL REFERENCES public.contests(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL DEFAULT auth.uid(),
  payment_status text NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid','Paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (contest_id, creator_id)
);
CREATE INDEX contest_entries_creator_idx ON public.contest_entries (creator_id, created_at DESC);
REVOKE ALL ON public.contest_entries FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.contest_entries TO authenticated;
GRANT UPDATE (payment_status) ON public.contest_entries TO authenticated;
GRANT ALL ON public.contest_entries TO service_role;
ALTER TABLE public.contest_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators and admins read entries" ON public.contest_entries FOR SELECT TO authenticated
  USING (creator_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Creators register for contests" ON public.contest_entries FOR INSERT TO authenticated
  WITH CHECK (creator_id = (select auth.uid()) AND payment_status = 'Unpaid'
    AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id = (select auth.uid()) AND m.account_type = 'creator')
    AND EXISTS (SELECT 1 FROM public.contests c WHERE c.id = contest_id AND c.is_published AND c.deadline > now()));
CREATE POLICY "Admins mark entries paid" ON public.contest_entries FOR UPDATE TO authenticated
  USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()));
CREATE POLICY "Creators and admins remove entries" ON public.contest_entries FOR DELETE TO authenticated
  USING ((creator_id = (select auth.uid()) AND payment_status = 'Unpaid') OR (select public.is_admin()));

ALTER POLICY "public-media images are viewable" ON storage.objects
  USING (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] = 'posters' AND (
      (storage.foldername(name))[2] = (select auth.uid())::text
      OR EXISTS (SELECT 1 FROM public.projects pr WHERE pr.poster_photo_path = name AND pr.is_published AND NOT pr.admin_hidden)
    ))
    OR ((storage.foldername(name))[1] = 'references' AND (
      (storage.foldername(name))[2] = (select auth.uid())::text
      OR EXISTS (SELECT 1 FROM public.projects pr WHERE pr.reference_files @> ARRAY[name] AND pr.is_published AND NOT pr.admin_hidden)
    ))
    OR ((storage.foldername(name))[1] = 'contests' AND EXISTS (SELECT 1 FROM public.contests c WHERE c.banner_path = name AND c.is_published))
    OR (select public.is_admin())
  ));
ALTER POLICY "public-media owners and admins upload" ON storage.objects
  WITH CHECK (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] IN ('posters','references') AND (storage.foldername(name))[2] = (select auth.uid())::text)
    OR ((storage.foldername(name))[1] = 'contests' AND (select public.is_admin()))
  ));
ALTER POLICY "public-media owners and admins remove" ON storage.objects
  USING (bucket_id = 'public-media' AND (
    ((storage.foldername(name))[1] IN ('posters','references') AND (storage.foldername(name))[2] = (select auth.uid())::text)
    OR ((storage.foldername(name))[1] = 'contests' AND (select public.is_admin()))
  ));

CREATE POLICY "portfolio-media creators upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "portfolio-media creators remove" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio-media' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "portfolio-media owners and reviewers view" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'portfolio-media' AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR (select public.is_admin())
    OR public.brand_can_view_creator((storage.foldername(name))[1])
  ));