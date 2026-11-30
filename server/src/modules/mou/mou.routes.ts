import { Router } from "express";
import { upload } from "../../lib/upload";
import { requireRole } from "../../middleware/auth";
import * as c from "./mou.controller";

export const mouRoutes = Router();
mouRoutes.get("/", c.list);
mouRoutes.get("/:id/pdf", c.pdf);
mouRoutes.put("/:id", c.update);
mouRoutes.put("/:id/terms", c.replaceTerms);
mouRoutes.patch("/:id/status", c.setStatus);
mouRoutes.patch("/:id/registry", c.updateRegistry);
mouRoutes.post("/:id/attachments", upload.single("file"), c.uploadAttachment);
mouRoutes.delete("/:id", requireRole("ADMIN"), c.remove);

export const attachmentRoutes = Router();
attachmentRoutes.get("/:id/download", c.downloadAttachment);
attachmentRoutes.delete("/:id", requireRole("ADMIN"), c.removeAttachment);