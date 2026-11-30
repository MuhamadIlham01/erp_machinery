import { Router } from "express";
import * as c from "./expense.controller";

export const expenseRoutes = Router();
expenseRoutes.get("/", c.list);
expenseRoutes.post("/", c.create);
expenseRoutes.get("/:id", c.get);
expenseRoutes.put("/:id", c.update);
expenseRoutes.delete("/:id", c.remove);
expenseRoutes.post("/:id/payments", c.recordPayment);

export const expensePaymentRoutes = Router();
expensePaymentRoutes.delete("/:id", c.removePayment);