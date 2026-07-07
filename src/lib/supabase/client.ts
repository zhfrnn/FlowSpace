"use client"

import { createBrowserClient } from "@supabase/ssr"
import type { Database } from "@/types/database"

/**
 * Supabase Client — Untuk browser (Client Components).
 * 
 * KENAPA "use client"?
 * Karena fungsi ini menggunakan createBrowserClient yang bergantung pada
 * browser API (document.cookie). Hanya bisa dipanggil di Client Components.
 * 
 * PANGGILAN:
 * import { createClient } from "@/lib/supabase/client"
 * const supabase = createClient()
 * const { data } = await supabase.from("tasks").select("*")
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
