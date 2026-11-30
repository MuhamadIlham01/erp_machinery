import { Router } from "express";
import { requireRole } from "../../middleware/auth";
import * as c from "./quotation.controller";

export const quotationRoutes = Router();
quotationRoutes.put("/:id", c.update);
quotationRoutes.patch("/:id/status", c.setStatus);
quotationRoutes.delete("/:id", requireRole("ADMIN"), c.remove);
