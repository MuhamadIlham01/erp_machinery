import { Prisma } from "@prisma/client";
import { marginPercent } from "../projects/project.calc";


export function actualProfit(revenue: Num, costs: Num) {
  const profit = D(revenue).minus(costs);
  return { profit, margin: marginPercent(profit, revenue) };
}

type Num = Prisma.Decimal | string | number;
const D = (v: Num) => new Prisma.Decimal(v);
const ZERO = new Prisma.Decimal(0);

export type PayStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";

export const sumDecimals = (xs: Num[]) =>
  xs.reduce<Prisma.Decimal>((s, x) => s.plus(x), ZERO);

// DPP + PPN. Pembulatan 2 desimal, setengah ke atas.
export function invoiceAmounts(subtotal: Num, ppnRate: Num) {
  const sub = D(subtotal).toDecimalPlaces(2);
  const ppnAmount = sub
    .times(D(ppnRate))
    .div(100)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  return { subtotal: sub, ppnAmount, total: sub.plus(ppnAmount) };
}

export function paymentStatus(total: Num, paid: Num): PayStatus {
  const p = D(paid);
  if (p.lte(0)) return "UNPAID";
  return p.gte(D(total)) ? "PAID" : "PARTIALLY_PAID";
}

export function invoiceBalance(total: Num, payments: Num[]) {
  const paid = sumDecimals(payments);
  return {
    paid,
    outstanding: D(total).minus(paid),
    status: paymentStatus(total, paid),
  };
}

// Jatuh tempo dibandingkan per tanggal (WIB). Hari jatuh tempo itu sendiri belum dianggap terlambat.
export function isOverdue(
  dueDate: Date,
  outstanding: Num,
  voided: boolean,
  now = new Date(),
) {
  if (voided || D(outstanding).lte(0)) return false;
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  return dueDate.toISOString().slice(0, 10) < today;
}

export type InvoiceLite = { total: Num; payments: Num[] };

// `invoices` hanya berisi invoice aktif (bukan void).
// Proyek baru "Lunas" jika semua termin MOU sudah ditagih DAN seluruh tagihan sudah dibayar.
export function projectFinancials(
  invoices: InvoiceLite[],
  termCount: number,
  termsInvoiced: number,
) {
  const invoiced = sumDecimals(invoices.map((i) => i.total));
  const received = sumDecimals(invoices.flatMap((i) => i.payments));
  let status = paymentStatus(invoiced, received);
  if (status === "PAID" && !(termCount > 0 && termsInvoiced >= termCount))
    status = "PARTIALLY_PAID";
  return {
    invoiced,
    received,
    outstanding: invoiced.minus(received),
    paymentStatus: status,
  };
}


