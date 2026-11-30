import { z } from "zod";
import { baseListQuery } from "../../lib/pagination";
import { dateString } from "../../lib/zod";

export const financeInvoiceQuery = baseListQuery.extend({
  sortBy: z.enum(["invoiceDate", "dueDate", "total", "invoiceNumber"]).default("invoiceDate"),
  customerId: z.string().optional(),
  projectId: z.string().optional(),
  paymentStatus: z.enum(["UNPAID", "PARTIALLY_PAID", "PAID"]).optional(),
  overdue: z.enum(["true", "false"]).optional().transform((v) => v === "true"),
  dateFrom: dateString.optional(),
  dateTo: dateString.optional(),
});

export type FinanceInvoiceQuery = z.infer<typeof financeInvoiceQuery>;