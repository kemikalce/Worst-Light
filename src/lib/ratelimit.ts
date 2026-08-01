import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

function makeLimiter(limit: number, window: Parameters<typeof Ratelimit.slidingWindow>[1]) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(limit, window),
    analytics: true,
    prefix: "worst-light",
  });
}

// New account creations per IP per day — blocks scripted throwaway-account farming.
export const registerLimiter = makeLimiter(5, "1 d");

// Login attempts per IP per 10 minutes — basic brute-force throttle.
export const loginLimiter = makeLimiter(20, "10 m");

// Analyses per IP per hour, independent of per-account trial count — blocks a single
// operator from spinning up many accounts on one connection to farm free analyses.
export const analyzeLimiter = makeLimiter(30, "1 h");

// Verification-email sends per address per hour — blocks email bombing.
export const verifyEmailLimiter = makeLimiter(3, "1 h");

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real;
  return "unknown";
}

/**
 * Returns { success: true } and does nothing if Upstash isn't configured, so the
 * app still runs locally without it — but you should set it before real launch.
 */
export async function checkRateLimit(limiter: Ratelimit | null, key: string) {
  if (!limiter) return { success: true, remaining: Infinity, reset: 0 };
  return limiter.limit(key);
}
