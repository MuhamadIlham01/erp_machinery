import { Request } from "express";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { lockInvoice } from "../../lib/lock";
import { FakturBody } from "./invoice.schema";

type AuthUser = NonNullable<Request["user"]>;

export async function create(
  invoiceId: string,
  input: FakturBody,
  user: AuthUser,
) {
  return prisma.$transaction(async (tx) => {
    await lockInvoice(tx, invoiceId);
    const inv = await tx.invoice.findUnique({
      where: { id: invoiceId },
      include: { faktur: { select: { id: true } } },
    });
    if (!inv) throw new AppError(404, "Invoice tidak ditemukan", "NOT_FOUND");
    if (inv.status === "VOID")
      throw new AppError(
        409,
        "Invoice yang di-void tidak bisa diberi faktur pajak.",
        "CONFLICT",
      );
    if (inv.faktur)
      throw new AppError(
        409,
        "Invoice ini sudah memiliki faktur pajak.",
        "CONFLICT",
      );

    const used = await tx.faktur.findUnique({
      where: { fakturNumber: input.fakturNumber },
      select: { id: true },
    });
    if (used)
      throw new AppError(409, "Nomor faktur pajak sudah dipakai.", "DUPLICATE");

    const faktur = await tx.faktur.create({
      data: {
        invoiceId,
        fakturNumber: input.fakturNumber,
        fakturDate: input.fakturDate,
        dpp: inv.subtotal, // dari invoice, bukan input pengguna
        ppnAmount: inv.ppnAmount,
        notes: input.notes,
      },
    });
    await tx.projectHistory.create({
      data: {
        projectId: inv.projectId,
        userId: user.id,
        field: "faktur",
        newValue: input.fakturNumber,
        note: inv.invoiceNumber,
      },
    });
    return faktur;
  });
}

export async function remove(id: string, user: AuthUser) {
  await prisma.$transaction(async (tx) => {
    const faktur = await tx.faktur.findUnique({
      where: { id },
      include: {
        invoice: { select: { projectId: true, invoiceNumber: true } },
      },
    });
    if (!faktur) throw new AppError(404, "Faktur tidak ditemukan", "NOT_FOUND");
    await tx.faktur.delete({ where: { id } });
    await tx.projectHistory.create({
      data: {
        projectId: faktur.invoice.projectId,
        userId: user.id,
        field: "faktur",
        oldValue: faktur.fakturNumber,
        note: `${faktur.invoice.invoiceNumber}: faktur dihapus`,
      },
    });
  });
}
