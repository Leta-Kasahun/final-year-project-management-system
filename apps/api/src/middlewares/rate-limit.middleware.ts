import rateLimit from "express-rate-limit";

interface RateLimiterOptions {
  windowMs: number;
  limit: number;
  message: string;
}

export function createRateLimiter({ windowMs, limit, message }: RateLimiterOptions) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      code: "TOO_MANY_REQUESTS",
      message,
    },
  });
}

export const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  message: "Too many requests from this IP, please try again later",
});

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: "Too many authentication attempts, please try again after 15 minutes",
});
