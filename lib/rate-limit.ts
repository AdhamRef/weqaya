/*
  A minimal fixed-window rate limiter.

  Scope, honestly: this counts in the memory of one server instance. On a
  serverless host (Vercel) each instance keeps its own window, so the effective
  limit is `max × instances`, and a cold start forgets everything. That makes it
  a brake on casual password guessing — not a defence against a distributed
  attacker. Move the counter to Redis/Upstash when that matters.
*/

interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();

/** Drop expired windows so the map can't grow without bound. */
function sweep(now: number): void {
  if (windows.size < 500) return;
  for (const [key, w] of windows) {
    if (w.resetAt <= now) windows.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  /** Attempts left in the current window. */
  remaining: number;
  /** Epoch ms when the window rolls over. */
  resetAt: number;
}

/**
 * Count one attempt against `key`. Returns `ok: false` once `max` attempts have
 * been made inside `windowMs`.
 */
export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = windows.get(key);
  if (!existing || existing.resetAt <= now) {
    const fresh = { count: 1, resetAt: now + windowMs };
    windows.set(key, fresh);
    return { ok: true, remaining: max - 1, resetAt: fresh.resetAt };
  }

  existing.count += 1;
  return {
    ok: existing.count <= max,
    remaining: Math.max(0, max - existing.count),
    resetAt: existing.resetAt,
  };
}
