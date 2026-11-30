import { Request } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { lockInvoice } from "../../lib/lock";
import { invoiceBalance } from "../finance/finance.calc";
import { PaymentBody } from "./invoice.schema";

type AuthUser = NonNullable<Request["user"]>;

export async function record(
  invoiceId: string,
  input: PaymentBody,
  user: AuthUser,
) {
  return prisma.$transaction(async (tx) => {
    await lockInvoice(tx, invoiceId); // serialisasi pembayaran bersamaan pada invoice yang sama
    const inv = await tx.invoice.findUnique({
      where: { id: invoiceId },
      include: { payments: { select: { amount: true } } },
    });
    if (!inv) throw new AppError(404, "Invoice tidak ditemukan", "NOT_FOUND");
    if (inv.status === "VOID")
      throw new AppError(
        409,
        "Invoice yang di-void tidak bisa menerima pembayaran.",
        "CONFLICT",
      );

    const { outstanding } = invoiceBalance(
      inv.total,
      inv.payments.map((p) => p.amount),
    );
    const amount = new Prisma.Decimal(input.amount);
    if (amount.gt(outstanding)) {
      throw new AppError(
        400,
        `Pembayaran melebihi sisa tagihan (Rp ${Number(outstanding).toLocaleString("id-ID")}).`,
        "OVERPAYMENT",
      );
    }

    const payment = await tx.payment.create({ data: { invoiceId, ...input } });
    await tx.projectHistory.create({
      data: {
        projectId: inv.projectId,
        userId: user.id,
        field: "payment",
        newValue: amount.toFixed(2),
        note: inv.invoiceNumber,
      },
    });
    return payment;
  });
}

export async function remove(id: string, user: AuthUser) {
  const found = await prisma.payment.findUnique({
    where: { id },
    select: { invoiceId: true },
  });
  if (!found)
    throw new AppError(404, "Pembayaran tidak ditemukan", "NOT_FOUND");

  await prisma.$transaction(async (tx) => {
    await lockInvoice(tx, found.invoiceId);
    const payment = await tx.payment.findUnique({
      where: { id },
      include: { invoice: true },
    });
    if (!payment) return;
    await tx.payment.delete({ where: { id } });
    await tx.projectHistory.create({
      data: {
        projectId: payment.invoice.projectId,
        userId: user.id,
        field: "payment",
        oldValue: payment.amount.toFixed(2),
        note: `${payment.invoice.invoiceNumber}: pembayaran dihapus`,
      },
    });
  });
}
