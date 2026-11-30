import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { skipTake } from "../../lib/pagination";
import { invoiceIdsByStatus } from "../../lib/paymentFilter";
import { invoiceInclude, serializeInvoice } from "../invoices/invoice.service";
import { actualProfit, invoiceBalance, isOverdue, sumDecimals } from "./finance.calc";
import { FinanceInvoiceQuery } from "./finance.schema";

const include = {
  ...invoiceInclude,
  customer: { select: { id: true, companyName: true } },
  project: { select: { id: true, code: true, name: true } },
} satisfies Prisma.InvoiceInclude;

// Invoice void tidak ditampilkan di Finance (tetap terlihat di detail proyek).
export async function listInvoices(q: FinanceInvoiceQuery) {
  const ids = q.paymentStatus || q.overdue ? await invoiceIdsByStatus(q.paymentStatus, q.overdue) : null;
  const where: Prisma.InvoiceWhereInput = {
    status: "ISSUED",
    ...(ids ? { id: { in: ids } } : {}),
    ...(q.customerId ? { customerId: q.customerId } : {}),
    ...(q.projectId ? { projectId: q.projectId } : {}),
    ...(q.search ? { invoiceNumber: { contains: q.search, mode: "insensitive" } } : {}),
    ...(q.dateFrom || q.dateTo
      ? {
          invoiceDate: {
            ...(q.dateFrom ? { gte: new Date(q.dateFrom) } : {}),
            ...(q.dateTo ? { lte: new Date(q.dateTo) } : {}),
          },
        }
      : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.invoice.findMany({
      where,
      orderBy: { [q.sortBy]: q.sortOrder } as Prisma.InvoiceOrderByWithRelationInput,
      ...skipTake(q),
      include,
    }),
    prisma.invoice.count({ where }),
  ]);
  return { items: rows.map(serializeInvoice), total };
}

export async function summary(role: Role) {
  const isAdmin = role === "ADMIN";
  const [invoices, expenses, expPaid] = await Promise.all([
    prisma.invoice.findMany({
      where: { status: "ISSUED" },
      select: { total: true, dueDate: true, payments: { select: { amount: true } } },
    }),
    isAdmin ? prisma.expense.findMany({ select: { amount: true, projectId: true } }) : Promise.resolve([]),
    isAdmin ? prisma.expensePayment.aggregate({ _sum: { amount: true } }) : Promise.resolve(null),
  ]);

  const invoiced = sumDecimals(invoices.map((i) => i.total));
  const received = sumDecimals(invoices.flatMap((i) => i.payments.map((p) => p.amount)));
  const overdue = invoices
    .map((i) => ({ i, bal: invoiceBalance(i.total, i.payments.map((p) => p.amount)) }))
    .filter(({ i, bal }) => isOverdue(i.dueDate, bal.outstanding, false));

  const base = {
    invoiced: invoiced.toFixed(2),
    received: received.toFixed(2),
    outstanding: invoiced.minus(received).toFixed(2),
    overdueCount: overdue.length,
    overdueAmount: sumDecimals(overdue.map(({ bal }) => bal.outstanding)).toFixed(2),
  };
  if (!isAdmin) return base;

  const projectCosts = sumDecimals(expenses.filter((e) => e.projectId).map((e) => e.amount));
  const operating = sumDecimals(expenses.filter((e) => !e.projectId).map((e) => e.amount));
  const paidOut = expPaid?._sum.amount ?? new Prisma.Decimal(0);
  const gross = actualProfit(invoiced, projectCosts);
  return {
    ...base,
    projectCosts: projectCosts.toFixed(2),
    operatingExpenses: operating.toFixed(2),
    totalExpenses: projectCosts.plus(operating).toFixed(2),
    costsPaid: paidOut.toFixed(2),
    payables: projectCosts.plus(operating).minus(paidOut).toFixed(2),
    grossProfit: gross.profit.toFixed(2),
    grossMarginPercent: gross.margin ? gross.margin.toFixed(2) : null,
    netProfit: gross.profit.minus(operating).toFixed(2),
  };
}
