import { proxy } from "@/proxy"

export async function middleware(request: Parameters<typeof proxy>[0]) {
  return proxy(request)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon-.*\\.png|manifest\\.webmanifest).*)"],
}
