import { Prisma } from "@prisma/client";

export const lockInvoice = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${id} FOR UPDATE`;

export const lockExpense = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "Expense" WHERE id = ${id} FOR UPDATE`;