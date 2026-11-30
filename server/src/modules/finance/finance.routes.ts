import { Router } from "express";
import * as c from "./finance.controller";

export const financeRoutes = Router();
financeRoutes.get("/summary", c.summary);
financeRoutes.get("/invoices", c.listInvoices);