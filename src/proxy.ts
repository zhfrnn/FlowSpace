import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/middleware"

/**
 * Proxy — Auth guard untuk FlowSpace.
 * 
 * Sebelumnya disebut "middleware", mulai Next.js 16 berganti nama
 * menjadi "proxy" karena lebih akurat menggambarkan fungsinya:
 * bertindak sebagai network proxy di depan aplikasi.
 * 
 * Fungsi:
 * 1. Update session (refresh token jika hampir expired)
 * 2. Cek apakah user punya session valid
 * 3. Jika tidak punya session & akses /dashboard → redirect ke /login
 * 4. Jika punya session & akses /login → redirect ke /dashboard
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Skip service worker
  if (pathname === "/sw.js") {
    return NextResponse.next()
  }

  const { supabase } = await updateSession(request)

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Proteksi: semua route yang butuh auth
  const protectedPaths = ["/dashboard", "/habits", "/tasks", "/focus", "/notes", "/projects", "/academic", "/calendar", "/ai-planner", "/settings", "/notifications"]
  if (!session && protectedPaths.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  // Redirect user yang sudah login dari halaman auth
  if (session && pathname === "/login") {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  // Lanjutkan request dengan security headers
  const response = NextResponse.next()
  response.headers.set("X-DNS-Prefetch-Control", "off")
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.json|icons/).*)"],
}
