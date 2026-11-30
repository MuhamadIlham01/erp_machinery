import { ExpenseCategory } from "@prisma/client";
import { z } from "zod";
import { baseListQuery } from "../../lib/pagination";
import { dateString, optionalText, positiveMoney, requiredDate, requiredText } from "../../lib/zod";

export const expenseBody = z.object({
  name: requiredText("Nama pengeluaran", 200),
  category: z.nativeEnum(ExpenseCategory),
  projectId: z.string().nullish().transform((v) => v || null),
  supplierId: z.string().nullish().transform((v) => v || null),
  amount: positiveMoney,
  transactionDate: requiredDate,
  notes: optionalText(2000),
});

export const expenseListQuery = baseListQuery.extend({
  sortBy: z.enum(["transactionDate", "amount", "name", "createdAt"]).default("transactionDate"),
  category: z.nativeEnum(ExpenseCategory).optional(),
  supplierId: z.string().optional(),
  projectId: z.string().optional(),
  paymentStatus: z.enum(["UNPAID", "PARTIALLY_PAID", "PAID"]).optional(),
  dateFrom: dateString.optional(),
  dateTo: dateString.optional(),
});

export type ExpenseBody = z.infer<typeof expenseBody>;
export type ExpenseListQuery = z.infer<typeof expenseListQuery>;