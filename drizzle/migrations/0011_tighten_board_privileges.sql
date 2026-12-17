REVOKE ALL ON public.member_profiles, public.projects, public.project_proposals, public.contests FROM anon, authenticated;

GRANT SELECT, INSERT ON public.member_profiles TO authenticated;
GRANT UPDATE (display_name, role_title, photo_path) ON public.member_profiles TO authenticated;

GRANT SELECT ON public.projects TO anon;
GRANT SELECT, INSERT, DELETE ON public.projects TO authenticated;
GRANT UPDATE (title, category, description, budget, deadline, duration_format, is_published, admin_hidden) ON public.projects TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.project_proposals TO authenticated;

GRANT SELECT ON public.contests TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contests TO authenticated;