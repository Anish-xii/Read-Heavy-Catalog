import rateLimit from "express-rate-limit";
import type { Request } from "express";
import type { JwtUser } from "./auth.middleware.js";

function actorKey(req: Request): string {
  const user = req.user as JwtUser | undefined;
  return user?.id ? `user:${user.id}` : `ip:${req.ip ?? "unknown"}`;
}

export const readRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 180,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 15,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export const writeRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  keyGenerator: actorKey,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});