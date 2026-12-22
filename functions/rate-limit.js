const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_ENTRIES = 10_000;

function extractClientIp(req) {
  const forwarded = typeof req?.get === "function"
    ? req.get("x-forwarded-for")
    : req?.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first;
  }
  if (typeof req?.ip === "string" && req.ip.trim()) {
    return req.ip.trim();
  }
  if (typeof req?.socket?.remoteAddress === "string" && req.socket.remoteAddress.trim()) {
    return req.socket.remoteAddress.trim();
  }
  return "unknown";
}

function createRateLimiter({
  windowMs = DEFAULT_WINDOW_MS,
  max = 60,
  maxEntries = DEFAULT_MAX_ENTRIES,
  now = () => Date.now(),
} = {}) {
  const buckets = new Map();
  let nextPruneAt = now() + windowMs;

  function prune(currentTime) {
    for (const [key, entry] of buckets) {
      if (currentTime >= entry.resetAt) {
        buckets.delete(key);
      }
    }
    nextPruneAt = currentTime + windowMs;
  }

  function check(req) {
    const currentTime = now();
    if (currentTime >= nextPruneAt || buckets.size >= maxEntries) {
      prune(currentTime);
    }

    const key = extractClientIp(req);
    let entry = buckets.get(key);
    if (!entry || currentTime >= entry.resetAt) {
      if (!entry && buckets.size >= maxEntries) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
      entry = { count: 1, resetAt: currentTime + windowMs };
      buckets.set(key, entry);
      return {
        allowed: true,
        remaining: Math.max(0, max - 1),
        retryAfterSeconds: 0,
      };
    }

    if (entry.count >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000));
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    entry.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, max - entry.count),
      retryAfterSeconds: 0,
    };
  }

  return {
    check,
    size: () => buckets.size,
  };
}

module.exports = { createRateLimiter, extractClientIp };
