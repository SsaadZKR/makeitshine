type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * Best-effort in-process rate limiter. Good enough to blunt accidental
 * double-submits and casual spam on a single Vercel instance. For serious
 * abuse protection, back this with Upstash Redis or Vercel KV — see README.
 */
export function rateLimit(key: string, limit = 8, windowMs = 60_000) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true as const, remaining: limit - 1 };
  }

  if (bucket.count >= limit) {
    const seconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return {
      ok: false as const,
      error: `You're doing that a little too quickly. Try again in ${seconds}s.`,
    };
  }

  bucket.count += 1;
  return { ok: true as const, remaining: limit - bucket.count };
}

export function checkRateLimit(userId: string, action: string, limit = 8, windowMs = 60_000) {
  return rateLimit(`${userId}:${action}`, limit, windowMs);
}
