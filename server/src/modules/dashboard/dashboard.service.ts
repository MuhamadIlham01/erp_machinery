import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { invoiceBalance, sumDecimals } from "../finance/finance.calc";
import { financialsForProjects } from "../finance/finance.queries";
import { summary } from "../finance/finance.service";
import { serializeProject } from "../projects/project.serializer";
import { projectInclude } from "../projects/project.types";

const PIPELINE = ["LEAD", "QUOTATION", "NEGOTIATION"] as const;
const ACTIVE = ["WON", "IN_PROGRESS"] as const;
const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// 12 bulan terakhir (termasuk bulan ini, WIB), format "YYYY-MM"
function monthKeys(n = 12) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  let y = Number(today.slice(0, 4));
  let m = Number(today.slice(5, 7));
  const keys: string[] = [];
  for (let i = 0; i < n; i++) {
    keys.unshift(`${y}-${String(m).padStart(2, "0")}`);
    m--;
    if (m === 0) {
      m = 12;
      y--;
    }
  }
  return keys;
}
const label = (k: string) => `${MON[Number(k.slice(5)) - 1]} ${k.slice(2, 4)}`;
const ZERO = new Prisma.Decimal(0);

export async function build(role: Role) {
  const isAdmin = role === "ADMIN";
  const keys = monthKeys();
  const from = new Date(`${keys[0]}-01`);

  const [kpiBase, totalProjects, activeProjects, openRows, recentRows, invoices, payments, expenses, ppn, issued] = await Promise.all([
    summary(role), // angka yang sama dengan halaman Finance
    prisma.project.count(),
    prisma.project.count({ where: { status: { in: [...ACTIVE] } } }),
    prisma.project.findMany({
      where: { status: { in: [...PIPELINE, ...ACTIVE] } },
      orderBy: { updatedAt: "desc" },
      include: projectInclude,
    }),
    prisma.project.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: projectInclude }),
    prisma.invoice.findMany({ where: { status: "ISSUED", invoiceDate: { gte: from } }, select: { invoiceDate: true, total: true } }),
    prisma.payment.findMany({ where: { paidAt: { gte: from }, invoice: { status: "ISSUED" } }, select: { paidAt: true, amount: true } }),
    isAdmin
      ? prisma.expense.findMany({ where: { transactionDate: { gte: from } }, select: { transactionDate: true, amount: true } })
      : Promise.resolve([]),
    isAdmin ? prisma.invoice.aggregate({ where: { status: "ISSUED" }, _sum: { ppnAmount: true } }) : Promise.resolve(null),
    prisma.invoice.findMany({
      where: { status: "ISSUED" },
      orderBy: { dueDate: "asc" },
      include: {
        payments: { select: { amount: true } },
        customer: { select: { companyName: true } },
        project: { select: { id: true, code: true } },
      },
    }),
  ]);

  // ----- Grafik bulanan -----
  const bucket = new Map(keys.map((k) => [k, { revenue: ZERO, cash: ZERO, expenses: ZERO }]));
  const add = (d: Date, field: "revenue" | "cash" | "expenses", v: Prisma.Decimal) => {
    const b = bucket.get(d.toISOString().slice(0, 7));
    if (b) b[field] = b[field].plus(v);
  };
  invoices.forEach((i) => add(i.invoiceDate, "revenue", i.total));
  payments.forEach((p) => add(p.paidAt, "cash", p.amount));
  expenses.forEach((e) => add(e.transactionDate, "expenses", e.amount));
  // Nilai di grafik dikonversi ke number hanya untuk tampilan; angka KPI tetap Decimal/string.
  const series = keys.map((k) => {
    const b = bucket.get(k)!;
    return {
      month: k,
      label: label(k),
      revenue: b.revenue.toNumber(),
      cash: b.cash.toNumber(),
      ...(isAdmin ? { expenses: b.expenses.toNumber() } : {}),
    };
  });

  // ----- Proyek -----
  const pipeline = openRows.filter((p) => (PIPELINE as readonly string[]).includes(p.status));
  const pipelineValue = sumDecimals(pipeline.map((p) => serializeProject(p, role).effectivePrice));
  const deals = openRows.slice(0, 8);
  const fin = await financialsForProjects([...new Set([...recentRows, ...deals].map((p) => p.id))]);
  const brief = (p: (typeof recentRows)[number]) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    status: p.status,
    customerName: p.customer.companyName,
    effectivePrice: serializeProject(p, role).effectivePrice,
    paymentStatus: fin.get(p.id)!.paymentStatus,
  });

  // ----- Piutang berjalan -----
  const open = issued
    .map((i) => ({ i, bal: invoiceBalance(i.total, i.payments.map((p) => p.amount)) }))
    .filter(({ bal }) => bal.outstanding.gt(0));
  const outstandingInvoices = open.slice(0, 6).map(({ i, bal }) => ({
    id: i.id,
    invoiceNumber: i.invoiceNumber,
    customerName: i.customer.companyName,
    projectId: i.project.id,
    projectCode: i.project.code,
    dueDate: i.dueDate,
    total: i.total.toFixed(2),
    outstanding: bal.outstanding.toFixed(2),
    overdue: i.dueDate.toISOString().slice(0, 10) < new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }),
  }));

  return {
    kpis: {
      ...kpiBase,
      totalProjects,
      activeProjects,
      pipelineProjects: pipeline.length,
      pipelineValue: pipelineValue.toFixed(2),
      ...(isAdmin ? { ppnOutput: (ppn?._sum.ppnAmount ?? ZERO).toFixed(2) } : {}),
    },
    series,
    recentProjects: recentRows.map(brief),
    activeDeals: deals.map(brief),
    outstandingInvoices,
    outstandingCount: open.length,
  };
}