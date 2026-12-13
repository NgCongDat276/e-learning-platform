import { Request, Response, NextFunction } from "express";
import { envConfig } from "../../config/env.config";

const WINDOW_MS = 60_000;
const CLEANUP_INTERVAL_MS = 5 * 60_000;

/**
 * Sliding-window in-memory rate limiter cho AI Tutor chat endpoint.
 * Giới hạn số câu hỏi mỗi phút theo userId (mặc định envConfig.AI.MAX_QUESTIONS_PER_MINUTE = 15).
 */
const requestTimestampsByKey = new Map<string, number[]>();
let lastCleanupAt = Date.now();

function cleanupStaleBuckets(now: number): void {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  lastCleanupAt = now;

  const cutoff = now - WINDOW_MS;
  for (const [key, timestamps] of requestTimestampsByKey.entries()) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      requestTimestampsByKey.delete(key);
    } else {
      requestTimestampsByKey.set(key, active);
    }
  }
}

export function aiChatRateLimiter(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const maxRequests = Math.max(1, envConfig.AI.MAX_QUESTIONS_PER_MINUTE || 15);
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  cleanupStaleBuckets(now);

  const key = req.user?.id || req.ip || "anonymous";
  const existing = requestTimestampsByKey.get(key) ?? [];
  const activeTimestamps = existing.filter((ts) => ts > cutoff);

  if (activeTimestamps.length >= maxRequests) {
    const oldestInWindow = activeTimestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + WINDOW_MS - now) / 1000),
    );

    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", "0");
    res.setHeader("Retry-After", String(retryAfterSeconds));

    res.status(429).json({
      success: false,
      statusCode: 429,
      message: `Bạn đã gửi quá ${maxRequests} câu hỏi trong 1 phút. Vui lòng thử lại sau ${retryAfterSeconds} giây.`,
      retryAfterSeconds,
    });
    return;
  }

  activeTimestamps.push(now);
  requestTimestampsByKey.set(key, activeTimestamps);

  res.setHeader("X-RateLimit-Limit", String(maxRequests));
  res.setHeader(
    "X-RateLimit-Remaining",
    String(Math.max(0, maxRequests - activeTimestamps.length)),
  );

  next();
}
