import { Router } from "express";
import { requireRole } from "../../middleware/auth";
import * as c from "./quotation.controller";

export const quotationRoutes = Router();
quotationRoutes.get("/:id/pdf", c.pdf);
quotationRoutes.patch("/:id/status", c.setStatus);
quotationRoutes.delete("/:id", requireRole("ADMIN"), c.remove);
