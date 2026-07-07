import { redirect } from "next/navigation"

/**
 * Root Page (/) — Redirect ke dashboard.
 * 
 * KENAPA REDIRECT?
 * Karena middleware akan mengecek:
 * - Jika sudah login → redirect ke /dashboard
 * - Jika belum login → redirect ke /login
 * 
 * Halaman ini hanya sebagai fallback.
 */
export default function Home() {
  redirect("/dashboard")
}
