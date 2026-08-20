"use server"

import { redirect } from "next/navigation"
import { createActionClient } from "@/lib/supabase/server"
import { sendWelcomeOnce } from "@/lib/email/send"

/**
 * signInWithGoogle — Redirect user ke Google OAuth consent screen.
 * 
 * Cara kerja:
 * 1. Server Action dipanggil dari tombol "Sign in with Google"
 * 2. Supabase membuat URL OAuth Google dengan redirect ke /auth/callback
 * 3. redirect() membawa user ke halaman login Google
 * 4. Setelah login, Google redirect ke /auth/callback?code=...
 */
export async function signInWithGoogle() {
  const supabase = await createActionClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  })

  if (error) {
    throw new Error(error.message)
  }

  redirect(data.url)
}

/**
 * signInWithEmail — Login dengan email & password.
 * 
 * formData: dari <form action={signInWithEmail}>
 *   - email: string
 *   - password: string
 */
export async function signInWithEmail(formData: FormData) {
  const supabase = await createActionClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  redirect("/dashboard")
}

/**
 * signUp — Register akun baru dengan email & password.
 * 
 * Catatan: Jika Supabase project mengaktifkan "Confirm email",
 * user akan menerima email verifikasi sebelum bisa login.
 */
export async function signUp(formData: FormData) {
  const supabase = await createActionClient()

  const email = formData.get("email") as string
  const password = formData.get("password") as string

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  })

  if (error) {
    return { error: error.message }
  }

  if (data.user) {
    const name = data.user.user_metadata?.full_name || email
    await sendWelcomeOnce(data.user.id, email, name)
  }

  redirect("/login?message=Check your email to confirm your account")
}

/**
 * signOut — Hapus session dan redirect ke login.
 */
export async function signOut() {
  const supabase = await createActionClient()
  await supabase.auth.signOut()
  redirect("/login")
}
