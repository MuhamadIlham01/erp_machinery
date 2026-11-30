import { Router } from "express";
import * as c from "./user.controller";

export const userRoutes = Router();
userRoutes.get("/", c.list);
userRoutes.post("/", c.create);
userRoutes.put("/:id", c.update);
userRoutes.post("/:id/reset-password", c.resetPassword);    