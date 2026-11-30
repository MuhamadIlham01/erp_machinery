import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";

const handler = (_req: Request, res: Response) => {
  res.status(429).json({
    success: false,
    error: { code: "TOO_MANY_REQUESTS", message: "Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit." },
  });
};

// Hanya percobaan gagal yang dihitung (skipSuccessfulRequests).
export const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, handler });
export const passwordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, handler });