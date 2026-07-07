import "server-only"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import type { Database } from "@/types/database"

/**
 * Supabase Server Client — Untuk Server Components (read-only).
 * 
 * KENAPA "server-only"?
 * File ini mengimpor server-only untuk memastikan kode ini TIDAK PERNAH
 * masuk ke bundle JavaScript client. Jika ada Client Component yang
 * mencoba mengimpor file ini, build akan error.
 * 
 * KENAPA cookies() perlu await?
 * Di Next.js 16, cookies() mengembalikan Promise. Ini karena akses
 * ke cookies membutuhkan informasi request yang baru tersedia saat
 * runtime.
 * 
 * MENGAPA setAll() NO-OP?
 * Next.js 16 hanya mengizinkan modifikasi cookies di Server Action
 * atau Route Handler. Di Server Component, cookie modification
 * akan throw error. Session refresh ditangani oleh middleware.
 * 
 * PANGGILAN:
 * const supabase = await createClient()   // Server Component
 * const supabase = await createActionClient() // Server Action
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        // No-op: cookies tidak bisa dimodifikasi di Server Component render
        setAll() {},
      },
    }
  )
}

/**
 * Supabase Action Client — Untuk Server Actions & Route Handlers.
 * Bisa membaca DAN menulis cookies.
 */
export async function createActionClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        },
      },
    }
  )
}
