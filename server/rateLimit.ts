type Bucket = { count: number; resetAt: number }

export type RateLimiter = {
  take: (key: string) => { ok: true } | { ok: false; retryAfterMs: number }
}

export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now): RateLimiter {
  const buckets = new Map<string, Bucket>()
  return {
    take(key) {
      const at = now()
      const current = buckets.get(key)
      if (!current || current.resetAt <= at) {
        buckets.set(key, { count: 1, resetAt: at + windowMs })
        return { ok: true }
      }
      if (current.count >= limit) return { ok: false, retryAfterMs: current.resetAt - at }
      current.count += 1
      return { ok: true }
    },
  }
}
