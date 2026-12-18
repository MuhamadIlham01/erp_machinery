import { Router } from "express";
import { requireRole } from "../../middleware/auth";
import * as c from "./invoice.controller";


export const invoiceRoutes = Router();
invoiceRoutes.get("/:id/pdf", c.pdf);
invoiceRoutes.put("/:id", c.update);
invoiceRoutes.post("/:id/void", requireRole("ADMIN"), c.voidInvoice);
invoiceRoutes.post("/:id/payments", c.recordPayment);
invoiceRoutes.post("/:id/faktur", c.createFaktur);

export const paymentRoutes = Router();
paymentRoutes.delete("/:id", requireRole("ADMIN"), c.removePayment);

export const fakturRoutes = Router();
fakturRoutes.delete("/:id", requireRole("ADMIN"), c.removeFaktur);
