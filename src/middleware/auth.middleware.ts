import type { NextFunction, Request, Response } from "express";
import passport from "passport";
import { ExtractJwt, Strategy as JwtStrategy } from "passport-jwt";
import { env } from "../config/env.js";
import { AppError } from "../shared/errors.js";

export type JwtUser = {
  id: string;
  role: "USER" | "ADMIN";
};

passport.use(
  new JwtStrategy(
    {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: env.JWT_SECRET,
    },
    (payload: { sub?: string; role?: "USER" | "ADMIN" }, done) => {
      if (!payload?.sub || !payload?.role) {
        return done(null, false);
      }
      return done(null, { id: payload.sub, role: payload.role } satisfies JwtUser);
    }
  )
);

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  passport.authenticate(
    "jwt",
    { session: false },
    (err: unknown, user: JwtUser | false | undefined) => {
      if (err) return next(err);
      if (!user) {
        return next(new AppError(401, "UNAUTHORIZED", "Invalid or missing token"));
      }
      req.user = user;
      return next();
    }
  )(req, res, next);
}

export function requireRole(...roles: Array<JwtUser["role"]>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user as JwtUser | undefined;
    if (!user) {
      return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    }
    if (!roles.includes(user.role)) {
      return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
    }
    return next();
  };
}