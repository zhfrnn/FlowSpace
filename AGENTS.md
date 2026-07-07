<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:flowspace-rules -->
# FlowSpace Project

## Supabase
- Project ref: `vlsbjnozvlnerxevslun`
- URL: `https://vlsbjnozvlnerxevslun.supabase.co`
- Region: `ap-southeast-1`
- DB password: `5d45cb66f065f58b00d1bb79069dbb17`
- Admin user: `admin@flowspace.app` / `Admin123!`

## Critical GoTrue Rules
- **NEVER insert directly into `auth.users` or `auth.identities`** — GoTrue v2.190.0 rejects users not created through its API
- Always create users via `POST /auth/v1/admin/users` with `email_confirm: true`
- The `on_auth_user_created` trigger MUST use `SECURITY DEFINER SET search_path = public` because GoTrue runs with `search_path=auth`
- The database role `supabase_auth_admin` owns `auth.users` and bypasses RLS, but other roles may not

## Keys
- Anon: `sb_publishable_YEQqPVbJ54FA4BBzFg6bVQ_7_OilTyS`
- Service role (legacy JWT): stored in `.env.local`
<!-- END:flowspace-rules -->
