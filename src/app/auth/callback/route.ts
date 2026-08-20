import { NextResponse } from "next/server"
import { createActionClient } from "@/lib/supabase/server"
import { sendWelcomeOnce } from "@/lib/email/send"

/**
 * Auth Callback — Dipanggil Google setelah user login.
 * 
 * Alur:
 * 1. Google redirect ke /auth/callback?code=xyz
 * 2. Tukar code dengan session via exchangeCodeForSession()
 * 3. Redirect ke /dashboard
 * 
 * KENAPA PERLU ROUTE INI?
 * Tanpa route ini, Supabase tidak bisa menukar OAuth code
 * dengan session token. Session disimpan di cookies oleh
 * createServerClient() secara otomatis.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/dashboard"

  if (code) {
    const supabase = await createActionClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user?.email) {
        const name =
          (user.user_metadata?.full_name as string | undefined) ||
          (user.user_metadata?.name as string | undefined) ||
          user.email
        await sendWelcomeOnce(user.id, user.email, name)
      }
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Jika gagal, redirect ke login dengan error
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
