// ponytail: in-memory Map, upgrade to Upstash/Redis if multi-instance scaling needed

interface Entry {
  count: number
  resetAt: number
}

const store = new Map<string, Entry>()

const cleanup = setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key)
  }
}, 60_000)
if (cleanup.unref) cleanup.unref()

export interface RateLimitResult {
  success: boolean
  remaining: number
  resetAt: number
}

export function rateLimit(opts: {
  key: string
  max: number
  windowMs: number
}): RateLimitResult {
  const now = Date.now()
  const entry = store.get(opts.key)

  if (!entry || entry.resetAt <= now) {
    store.set(opts.key, { count: 1, resetAt: now + opts.windowMs })
    return { success: true, remaining: opts.max - 1, resetAt: now + opts.windowMs }
  }

  if (entry.count >= opts.max) {
    return { success: false, remaining: 0, resetAt: entry.resetAt }
  }

  entry.count++
  return { success: true, remaining: opts.max - entry.count, resetAt: entry.resetAt }
}
