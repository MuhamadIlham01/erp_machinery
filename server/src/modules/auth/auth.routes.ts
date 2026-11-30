import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { loginLimiter, passwordLimiter } from "../../middleware/rateLimit";
import * as c from "./auth.controller";

export const authRoutes = Router();
authRoutes.post("/login", loginLimiter, c.login);
authRoutes.post("/logout", c.logout);
authRoutes.get("/me", requireAuth, c.me);
authRoutes.post("/change-password", requireAuth, passwordLimiter, c.changePassword);