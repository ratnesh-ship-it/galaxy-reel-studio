ALTER POLICY "Creators and admins delete proposals" ON public.project_proposals
  USING ((creator_id = (select auth.uid()) AND status = 'Pending') OR (select public.is_admin()));

-- Regression checks run with the actual authenticated role. The inner block
-- always rolls back its fixtures, including any cascaded messages.
DO $$
DECLARE
  brand_id uuid := gen_random_uuid();
  creator uuid := gen_random_uuid();
  stranger uuid := gen_random_uuid();
  project uuid := gen_random_uuid();
  proposal uuid;
  administrator uuid;
  state text;
  deleted integer;
BEGIN
  BEGIN
    SELECT user_id INTO administrator FROM public.admin_users WHERE role = 'admin' LIMIT 1;
    INSERT INTO public.member_profiles (user_id, account_type, display_name, contact_email)
      VALUES (brand_id, 'brand', 'Withdrawal regression fixture', 'fixture@example.invalid');
    PERFORM set_config('request.jwt.claims', json_build_object('sub', brand_id, 'role', 'authenticated')::text, true);
    INSERT INTO public.projects (id, owner_id, title, category, description, budget, deadline, duration_format)
      VALUES (project, brand_id, 'Withdrawal regression fixture', 'Other', 'Temporary regression fixture', 'Test only', current_date + 1, 'Test only');

    FOREACH state IN ARRAY ARRAY['Pending', 'Rejected', 'Shortlisted', 'Accepted'] LOOP
      proposal := gen_random_uuid();
      INSERT INTO public.project_proposals (id, project_id, creator_id, message, status)
        VALUES (proposal, project, creator, 'Temporary regression fixture', state);
      IF state <> 'Pending' THEN
        INSERT INTO public.proposal_messages (proposal_id, sender_id, body)
          VALUES (proposal, brand_id, 'Conversation must be preserved');
      END IF;
      PERFORM set_config('request.jwt.claims', json_build_object('sub', creator, 'role', 'authenticated')::text, true);
      EXECUTE 'SET LOCAL ROLE authenticated';
      DELETE FROM public.project_proposals WHERE id = proposal;
      GET DIAGNOSTICS deleted = ROW_COUNT;
      EXECUTE 'RESET ROLE';
      IF (state = 'Pending' AND deleted <> 1) OR (state <> 'Pending' AND deleted <> 0) THEN
        RAISE EXCEPTION 'Incorrect withdrawal permission for %', state;
      END IF;
      IF state <> 'Pending' THEN
        IF NOT EXISTS (SELECT 1 FROM public.proposal_messages WHERE proposal_id = proposal) THEN
          RAISE EXCEPTION 'Withdrawal erased the % conversation', state;
        END IF;
        DELETE FROM public.project_proposals WHERE id = proposal;
      END IF;
    END LOOP;

    proposal := gen_random_uuid();
    INSERT INTO public.project_proposals (id, project_id, creator_id, message)
      VALUES (proposal, project, creator, 'Temporary regression fixture');
    PERFORM set_config('request.jwt.claims', json_build_object('sub', stranger, 'role', 'authenticated')::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    DELETE FROM public.project_proposals WHERE id = proposal;
    GET DIAGNOSTICS deleted = ROW_COUNT;
    EXECUTE 'RESET ROLE';
    IF deleted <> 0 THEN RAISE EXCEPTION 'Another creator can withdraw an application'; END IF;

    UPDATE public.project_proposals SET status = 'Accepted' WHERE id = proposal;
    IF administrator IS NOT NULL THEN
      PERFORM set_config('request.jwt.claims', json_build_object('sub', administrator, 'role', 'authenticated')::text, true);
      EXECUTE 'SET LOCAL ROLE authenticated';
      DELETE FROM public.project_proposals WHERE id = proposal;
      GET DIAGNOSTICS deleted = ROW_COUNT;
      EXECUTE 'RESET ROLE';
      IF deleted <> 1 THEN RAISE EXCEPTION 'Admin cannot remove decided application'; END IF;
      INSERT INTO public.project_proposals (id, project_id, creator_id, message, status)
        VALUES (proposal, project, creator, 'Temporary regression fixture', 'Accepted');
    END IF;
    INSERT INTO public.proposal_messages (proposal_id, sender_id, body)
      VALUES (proposal, brand_id, 'Project cascade fixture');
    PERFORM set_config('request.jwt.claims', json_build_object('sub', brand_id, 'role', 'authenticated')::text, true);
    EXECUTE 'SET LOCAL ROLE authenticated';
    DELETE FROM public.projects WHERE id = project;
    GET DIAGNOSTICS deleted = ROW_COUNT;
    EXECUTE 'RESET ROLE';
    IF deleted <> 1 OR EXISTS (SELECT 1 FROM public.project_proposals WHERE id = proposal)
      OR EXISTS (SELECT 1 FROM public.proposal_messages WHERE proposal_id = proposal) THEN
      RAISE EXCEPTION 'Owner project deletion no longer cascades';
    END IF;
    RAISE EXCEPTION USING ERRCODE = 'PT001', MESSAGE = 'Regression checks passed; discard fixtures';
  EXCEPTION WHEN SQLSTATE 'PT001' THEN
    RAISE NOTICE 'Proposal withdrawal regression checks passed; fixtures rolled back';
  END;
END $$;