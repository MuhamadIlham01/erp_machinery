import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { actualProfit, projectFinancials, sumDecimals } from "./finance.calc";

export type ProjectFinancialsDto = {
  invoicedTotal: string;
  cashReceived: string;
  outstanding: string;
  paymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
  allSettled: boolean;
};

// Satu kali query untuk banyak proyek (dipakai tabel daftar proyek dan halaman detail).
export async function financialsForProjects(projectIds: string[]) {
  const [invoices, terms] = await Promise.all([
    prisma.invoice.findMany({
      where: { projectId: { in: projectIds }, status: "ISSUED" },
      select: {
        projectId: true,
        total: true,
        payments: { select: { amount: true } },
      },
    }),
    prisma.paymentTerm.findMany({
      where: {
        mou: { projectId: { in: projectIds }, status: { not: "CANCELLED" } },
      },
      select: {
        mou: { select: { projectId: true } },
        invoices: { where: { status: "ISSUED" }, select: { id: true } },
      },
    }),
  ]);

  const result = new Map<string, ProjectFinancialsDto>();
  for (const id of projectIds) {
    const inv = invoices
      .filter((i) => i.projectId === id)
      .map((i) => ({
        total: i.total,
        payments: i.payments.map((p) => p.amount),
      }));
    const t = terms.filter((x) => x.mou.projectId === id);
    const f = projectFinancials(
      inv,
      t.length,
      t.filter((x) => x.invoices.length > 0).length
    );
    result.set(id, {
      invoicedTotal: f.invoiced.toFixed(2),
      cashReceived: f.received.toFixed(2),
      outstanding: f.outstanding.toFixed(2),
      paymentStatus: f.paymentStatus,
      allSettled: f.paymentStatus === "PAID",
    });
  }
  return result;
}

export async function actualsForProject(projectId: string) {
  const [rev, expenses] = await Promise.all([
    prisma.invoice.aggregate({
      where: { projectId, status: "ISSUED" },
      _sum: { total: true },
    }),
    prisma.expense.findMany({
      where: { projectId },
      select: { amount: true, payments: { select: { amount: true } } },
    }),
  ]);
  const revenue = rev._sum.total ?? new Prisma.Decimal(0);
  const costs = sumDecimals(expenses.map((e) => e.amount));
  const paid = sumDecimals(expenses.flatMap((e) => e.payments.map((p) => p.amount)));
  const { profit, margin } = actualProfit(revenue, costs);
  return {
    actualRevenue: revenue.toFixed(2),
    actualCosts: costs.toFixed(2),
    costsPaid: paid.toFixed(2),
    actualProfit: profit.toFixed(2),
    actualMarginPercent: margin ? margin.toFixed(2) : null,
  };
}