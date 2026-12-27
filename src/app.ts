import express from "express";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "./shared/errors.js";

export const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Unexpected error" },
  });
});
