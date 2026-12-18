// shortcut: in-memory, so it resets on restart and isn't shared between instances.
// Fine for one Railway instance, move to Postgres/Redis if we scale out.
const hits = new Map<string, { count: number; resetAt: number }>();

// Returns true if the request is allowed.
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const entry = hits.get(key);

  if (!entry || entry.resetAt <= now) {
    // Drop expired keys now and then so the map can't grow forever.
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  entry.count++;
  return entry.count <= limit;
}

export function clientIp(headers: Headers) {
  // Use the last x-forwarded-for entry: Railway's proxy adds the real client IP there.
  // Earlier entries come from the visitor and could be faked to dodge the limit.
  const forwarded = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return forwarded || "unknown";
}
