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
    if (error.message.includes("Invalid login credentials")) {
      return { error: "Invalid email or password. If you registered with Google, use the Google button above. If you don't have an account yet, sign up first." }
    }
    if (error.message.includes("Email not confirmed")) {
      return { error: "Please check your email and confirm your account before signing in." }
    }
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
    if (error.message.includes("already registered")) {
      return { error: "This email is already registered. Please sign in instead." }
    }
    if (error.message.includes("Password")) {
      return { error: "Password must be at least 6 characters." }
    }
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

/**
 * forgotPassword — Kirim email reset password ke alamat yang diberikan.
 */
export async function forgotPassword(
  email: string
): Promise<{ error?: string; success?: string }> {
  if (!email) {
    return { error: "Enter your email first, then click Forgot password." }
  }

  const supabase = await createActionClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: "Check your email for a password reset link." }
}
