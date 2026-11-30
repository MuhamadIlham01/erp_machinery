import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type PayStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";

const cond = (s: PayStatus, total: Prisma.Sql) =>
  s === "UNPAID"
    ? Prisma.sql`COALESCE(p.paid, 0) = 0`
    : s === "PARTIALLY_PAID"
      ? Prisma.sql`COALESCE(p.paid, 0) > 0 AND COALESCE(p.paid, 0) < ${total}`
      : Prisma.sql`COALESCE(p.paid, 0) >= ${total}`;

export async function expenseIdsByStatus(s: PayStatus) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT e.id FROM "Expense" e
    LEFT JOIN (SELECT "expenseId", SUM(amount) AS paid FROM "ExpensePayment" GROUP BY "expenseId") p
      ON p."expenseId" = e.id
    WHERE ${cond(s, Prisma.raw("e.amount"))}`;
  return rows.map((r) => r.id);
}

export async function invoiceIdsByStatus(s: PayStatus | undefined, overdue: boolean) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT i.id FROM "Invoice" i
    LEFT JOIN (SELECT "invoiceId", SUM(amount) AS paid FROM "Payment" GROUP BY "invoiceId") p
      ON p."invoiceId" = i.id
    WHERE i.status = 'ISSUED'
      AND ${s ? cond(s, Prisma.raw("i.total")) : Prisma.sql`TRUE`}
      AND ${
        overdue
          ? Prisma.sql`i."dueDate"::date < (NOW() AT TIME ZONE 'Asia/Jakarta')::date AND COALESCE(p.paid, 0) < i.total`
          : Prisma.sql`TRUE`
      }`;
  return rows.map((r) => r.id);
}