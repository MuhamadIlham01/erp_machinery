import { Router } from "express";
import { requireRole } from "../../middleware/auth";
import * as c from "./customer.controller";

export const customerRoutes = Router();
customerRoutes.get("/", c.list);
customerRoutes.get("/options", c.options); // harus sebelum "/:id"
customerRoutes.get("/industries", c.industries);
customerRoutes.post("/", c.create);
customerRoutes.get("/:id", c.get);
customerRoutes.put("/:id", c.update);
customerRoutes.delete("/:id", requireRole("ADMIN"), c.remove);
