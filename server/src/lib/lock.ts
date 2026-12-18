import { Prisma } from "@prisma/client";

export const lockInvoice = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${id} FOR UPDATE`;

export const lockExpense = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "Expense" WHERE id = ${id} FOR UPDATE`;

// Serialisasi invoice issuance for a payment term. The active invoice check
// alone is not sufficient: concurrent transactions can both observe none.
export const lockPaymentTerm = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT id FROM "PaymentTerm" WHERE id = ${id} FOR UPDATE`;
