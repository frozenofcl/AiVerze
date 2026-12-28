-- Disposable test DB only. Apply all.sql first.
BEGIN;
DO $$ BEGIN
  ASSERT (SELECT count(*)=3 FROM pg_policies WHERE schemaname='private'
    AND policyname='deny_client_access' AND permissive='RESTRICTIVE'
    AND qual='false' AND with_check='false');
END $$;
INSERT INTO auth.users(id) VALUES ('11111111-1111-4111-a111-111111111111'), ('22222222-2222-4222-a222-222222222222');
INSERT INTO public.user_preferences(user_key,role,referral_source) VALUES
('supabase_11111111-1111-4111-a111-111111111111','developer','{"username":"one","deletionReason":"secret"}'),
('guest_11111111-1111-4111-a111-111111111111','developer','{}');
SET LOCAL ROLE anon;
DO $$ BEGIN
  ASSERT NOT has_table_privilege('public.user_preferences','SELECT');
  ASSERT NOT has_table_privilege('public.builder_profiles','UPDATE');
  ASSERT NOT has_table_privilege('private.builder_profiles','UPDATE');
  ASSERT (SELECT total=2 FROM public.community_counts);
  ASSERT NOT has_table_privilege('public.entries','INSERT');
  ASSERT NOT has_function_privilege('public.sync_catalog_entry(jsonb)', 'EXECUTE');
  ASSERT NOT has_function_privilege('public.clear_user_chats_by_admin(text,text)', 'EXECUTE');
  ASSERT NOT has_table_privilege('public.user_chats','TRUNCATE');
  ASSERT NOT private.can_access_user_key('guest_11111111-1111-4111-a111-111111111111');
  ASSERT (SELECT count(*)=1 FROM public.builder_profiles WHERE referral_source NOT LIKE '%secret%');
END $$;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"22222222-2222-4222-a222-222222222222","user_metadata":{"role":"admin"}}';
DO $$ BEGIN
  ASSERT NOT private.is_admin();
  ASSERT NOT has_table_privilege('public.admin_audit_logs','TRUNCATE');
  ASSERT NOT has_table_privilege('public.entries','TRIGGER');
  ASSERT NOT has_table_privilege('public.user_chats','REFERENCES');
  ASSERT private.valid_citations('[{"text":"Paper","url":"https://example.org"}]');
  ASSERT NOT private.valid_citations('[{"text":"Paper","url":"file:///bad"}]');
  ASSERT (SELECT count(*)=0 FROM public.user_preferences);
  BEGIN
    PERFORM public.clear_user_chats_by_admin('someone');
    RAISE EXCEPTION 'non-admin allowed';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Unauthorized:%' THEN RAISE; END IF;
  END;
  FOR i IN 1..40 LOOP ASSERT public.consume_chat_request()='ok'; END LOOP;
  ASSERT public.consume_chat_request()='limited';
  INSERT INTO public.entries(name,type,task,summary,url,submitted_by)
    VALUES ('sample','Model','NLP','test','https://example.com',private.app_user_key());
  BEGIN
    INSERT INTO public.entries(name,type,task,summary,url,submitted_by)
      VALUES ('invalid','Model','NLP','test','file:///bad',private.app_user_key());
    RAISE EXCEPTION 'invalid scheme accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  FOR i IN 2..5 LOOP
    INSERT INTO public.entries(name,type,task,summary,submitted_by)
      VALUES ('sample'||i,'Model','NLP','test',private.app_user_key());
  END LOOP;
  BEGIN
    INSERT INTO public.entries(name,type,task,summary,submitted_by)
      VALUES ('sample6','Model','NLP','test',private.app_user_key());
    RAISE EXCEPTION 'submission limit bypass';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Submission limit reached' THEN RAISE; END IF;
  END;
END $$;
SET LOCAL request.jwt.claims = '{"sub":"22222222-2222-4222-a222-222222222222","app_metadata":{"role":"admin"}}';
SELECT public.set_user_suspension('11111111-1111-4111-a111-111111111111',now()+interval '1 day');
SELECT public.get_admin_users();
SELECT public.clear_user_chats_by_admin('11111111-1111-4111-a111-111111111111');
SET LOCAL request.jwt.claims = '{"sub":"11111111-1111-4111-a111-111111111111"}';
DO $$ BEGIN
  ASSERT public.consume_chat_request()='blocked';
  BEGIN
    UPDATE public.user_preferences SET referral_source='{}';
    IF FOUND THEN RAISE EXCEPTION 'suspension bypass'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.set_user_suspension(auth.uid()::text,NULL);
    RAISE EXCEPTION 'suspension bypass';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
ROLLBACK;
