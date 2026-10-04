const CACHE = "flowspace-v1"
const PRECACHE = ["/", "/icon-192.png", "/icon-512.png"]

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)))
  self.skipWaiting()
})

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return

  // Skip Next.js internal chunks and HMR — never cache these
  const url = new URL(e.request.url)
  if (url.pathname.startsWith("/_next/") || url.pathname.includes("webpack-hmr")) {
    return
  }

  // RSC flight (client-side navigation) — always network, never cached,
  // otherwise stale payloads make pages render empty until a hard refresh
  if (url.searchParams.has("_rsc") || e.request.headers.get("RSC")) {
    return
  }

  // Network-first for navigation
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const clone = res.clone()
          caches.open(CACHE).then((c) => c.put(e.request, clone))
          return res
        })
        .catch(() => caches.match(e.request).then((r) => r || caches.match("/")))
    )
    return
  }

  // Cache-first for static assets
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached
      return fetch(e.request).then((res) => {
        const clone = res.clone()
        caches.open(CACHE).then((c) => c.put(e.request, clone))
        return res
      })
    })
  )
})
