ALTER TABLE public.contests ADD COLUMN owner_id uuid DEFAULT auth.uid(), ADD COLUMN kind text NOT NULL DEFAULT 'contest' CHECK (kind IN ('contest','event')), ADD COLUMN city text, ADD COLUMN venue text, ADD COLUMN starts_at timestamptz, ADD COLUMN admin_hidden boolean NOT NULL DEFAULT false;
CREATE INDEX contests_owner_id_idx ON public.contests(owner_id);
CREATE OR REPLACE FUNCTION public.guard_contest_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
IF NOT public.is_admin() THEN
 IF TG_OP = 'INSERT' THEN IF NEW.owner_id IS DISTINCT FROM auth.uid() OR NEW.admin_hidden THEN RAISE EXCEPTION 'Not allowed'; END IF;
 ELSE IF NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.admin_hidden IS DISTINCT FROM OLD.admin_hidden THEN RAISE EXCEPTION 'Not allowed'; END IF; END IF;
 IF NEW.banner_path IS NOT NULL AND NEW.banner_path NOT LIKE 'contests/' || auth.uid()::text || '/%' THEN RAISE EXCEPTION 'Use your own banner'; END IF;
END IF;
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.guard_contest_owner() FROM PUBLIC;
CREATE TRIGGER guard_contest_owner BEFORE INSERT OR UPDATE ON public.contests FOR EACH ROW EXECUTE FUNCTION public.guard_contest_owner();
ALTER POLICY "Members read contests" ON public.contests USING ((is_published AND NOT admin_hidden) OR owner_id = (select auth.uid()) OR (select public.is_admin()));
ALTER POLICY "Published contests are public" ON public.contests USING (is_published AND NOT admin_hidden);
CREATE POLICY "Brands publish own contests" ON public.contests FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()) AND NOT admin_hidden AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='brand'));
CREATE POLICY "Brands edit own contests" ON public.contests FOR UPDATE TO authenticated USING (owner_id=(select auth.uid()) AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='brand')) WITH CHECK (owner_id=(select auth.uid()) AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='brand'));
CREATE POLICY "Brands delete own contests" ON public.contests FOR DELETE TO authenticated USING (owner_id=(select auth.uid()) AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='brand'));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.contests TO authenticated;
GRANT SELECT ON public.contests TO anon;
CREATE POLICY "Brands upload own contest banners" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='public-media' AND (storage.foldername(name))[1]='contests' AND (storage.foldername(name))[2]=(select auth.uid())::text AND EXISTS (SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='brand'));
CREATE POLICY "Brands view own contest banners" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='public-media' AND (storage.foldername(name))[1]='contests' AND (storage.foldername(name))[2]=(select auth.uid())::text);
CREATE POLICY "Brands remove own contest banners" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='public-media' AND (storage.foldername(name))[1]='contests' AND (storage.foldername(name))[2]=(select auth.uid())::text);
CREATE OR REPLACE FUNCTION public.visible_contest_banner(path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.contests c WHERE c.banner_path=path AND c.is_published AND NOT c.admin_hidden) $$;
REVOKE ALL ON FUNCTION public.visible_contest_banner(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.visible_contest_banner(text) TO anon,authenticated;
ALTER POLICY "public-media images are viewable" ON storage.objects USING (bucket_id='public-media' AND (((storage.foldername(name))[1]='posters' AND ((storage.foldername(name))[2]=(select auth.uid())::text OR EXISTS(SELECT 1 FROM public.projects pr WHERE pr.poster_photo_path=name AND pr.is_published AND NOT pr.admin_hidden))) OR ((storage.foldername(name))[1]='references' AND ((storage.foldername(name))[2]=(select auth.uid())::text OR EXISTS(SELECT 1 FROM public.projects pr WHERE pr.reference_files @> ARRAY[name] AND pr.is_published AND NOT pr.admin_hidden))) OR ((storage.foldername(name))[1]='contests' AND public.visible_contest_banner(name)) OR (select public.is_admin())));
ALTER POLICY "Creators register for contests" ON public.contest_entries WITH CHECK (creator_id=(select auth.uid()) AND payment_status='Unpaid' AND EXISTS(SELECT 1 FROM public.member_profiles m WHERE m.user_id=(select auth.uid()) AND m.account_type='creator') AND EXISTS(SELECT 1 FROM public.contests c WHERE c.id=contest_entries.contest_id AND c.is_published AND NOT c.admin_hidden AND c.deadline>now()));