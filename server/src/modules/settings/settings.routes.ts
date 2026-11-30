import { Router } from "express";
import { logoUpload } from "../../lib/upload";
import { requireRole } from "../../middleware/auth";
import * as c from "./settings.controller";

export const settingsRoutes = Router();
settingsRoutes.get("/public", c.publicView);
settingsRoutes.get("/logo", c.getLogo);
settingsRoutes.get("/", requireRole("ADMIN"), c.get);
settingsRoutes.put("/", requireRole("ADMIN"), c.update);
settingsRoutes.post("/logo", requireRole("ADMIN"), logoUpload.single("file"), c.uploadLogo);
settingsRoutes.delete("/logo", requireRole("ADMIN"), c.removeLogo);