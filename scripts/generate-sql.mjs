import bcrypt from "bcryptjs"
import crypto from "crypto"

const email = "admin@flowspace.app"
const password = "Admin123!"
const hash = bcrypt.hashSync(password, 10)
const userId = crypto.randomUUID()
const now = new Date().toISOString()

console.log(`
INSERT INTO auth.users (
  instance_id, id, aud, role, email,
  encrypted_password, email_confirmed_at,
  confirmation_sent_at,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  is_sso_user, is_anonymous
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  '${userId}',
  'authenticated',
  'authenticated',
  '${email}',
  '${hash}',
  '${now}',
  '${now}',
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Admin"}',
  '${now}',
  '${now}',
  false,
  false
);

INSERT INTO auth.identities (
  provider_id, user_id, identity_data, provider,
  id, created_at, updated_at, last_sign_in_at
) VALUES (
  '${email}',
  '${userId}',
  jsonb_build_object('sub', '${userId}', 'email', '${email}'),
  'email',
  '${userId}',
  '${now}',
  '${now}',
  '${now}'
);

INSERT INTO profiles (id, display_name, created_at, updated_at)
VALUES (
  '${userId}',
  'Admin',
  '${now}',
  '${now}'
);

ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;
`)
