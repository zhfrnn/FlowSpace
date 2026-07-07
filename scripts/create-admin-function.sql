-- Run this in the Supabase Dashboard SQL Editor
-- If it fails, first run: SELECT current_user;
-- Then try running each statement separately

DO $$
DECLARE
  user_id uuid := gen_random_uuid();
  now_val timestamptz := now();
  pw_hash text := '$2b$10$FDv0kHri7w7m1SI84OlXGu.OVFTmKHGEdxW1KgncbcDhlR/Q4KWci';
BEGIN
  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    confirmation_sent_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    is_sso_user, is_anonymous
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    user_id,
    'authenticated',
    'authenticated',
    'admin@flowspace.app',
    pw_hash,
    now_val,
    now_val,
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Admin"}',
    now_val,
    now_val,
    false,
    false
  );

  INSERT INTO auth.identities (
    provider_id, user_id, identity_data, provider,
    id, created_at, updated_at, last_sign_in_at
  ) VALUES (
    'admin@flowspace.app',
    user_id,
    jsonb_build_object('sub', user_id::text, 'email', 'admin@flowspace.app'),
    'email',
    user_id,
    now_val,
    now_val,
    now_val
  );

  INSERT INTO public.profiles (id, display_name, created_at, updated_at)
  VALUES (user_id, 'Admin', now_val, now_val);

  RAISE NOTICE 'Admin user created with id: %', user_id;
END $$;
