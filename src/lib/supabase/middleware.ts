import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import type { Database } from "@/types/database"

/**
 * Supabase Middleware Client — Untuk middleware.ts.
 * 
 * KENAPA BERBEDA DENGAN server.ts?
 * Middleware berjalan di Edge Runtime, bukan Node.js.
 * Edge Runtime tidak memiliki akses ke `cookies()` dari next/headers.
 * Sebagai gantinya, kita membaca cookies dari `request.cookies`.
 * 
 * BAGAIMANA CARA KERJA?
 * 1. Baca cookies dari request yang masuk
 * 2. Buat Supabase client dengan cookies tersebut
 * 3. Setelah request diproses, tulis ulang cookies ke response
 * 4. Return { supabase, supabaseResponse } untuk dipakai middleware
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          )
        },
      },
    }
  )

  return { supabase, supabaseResponse }
}
