import { Router } from "express";
import { requireRole } from "../../middleware/auth";
import * as c from "./supplier.controller";

export const supplierRoutes = Router();
supplierRoutes.get("/", c.list);
supplierRoutes.get("/options", c.options);
supplierRoutes.post("/", c.create);
supplierRoutes.get("/:id", c.get);
supplierRoutes.put("/:id", c.update);
supplierRoutes.delete("/:id", requireRole("ADMIN"), c.remove);
