/**
 * Small in-memory fixed-window rate limiter (best effort, per server instance).
 * Used to keep the public downloader endpoints from being hammered.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

interface RateStore {
  __ptcDownloaderRate?: Map<string, Bucket>;
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const realIp = request.headers.get("x-real-ip") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || realIp.trim() || "local";
  return ip.slice(0, 64);
}

export function checkRateLimit(scope: string, key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const store = globalThis as unknown as RateStore;
  if (!store.__ptcDownloaderRate) store.__ptcDownloaderRate = new Map();
  const map = store.__ptcDownloaderRate;
  const now = Date.now();
  const bucketKey = `${scope}:${key}`;
  const bucket = map.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    map.set(bucketKey, { count: 1, resetAt: now + windowMs });
    if (map.size > 10000) {
      for (const [k, b] of map) if (b.resetAt <= now) map.delete(k);
    }
    return { ok: true, retryAfter: 0 };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}
