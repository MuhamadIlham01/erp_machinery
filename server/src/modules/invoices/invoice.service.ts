import type { Request } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { lockInvoice, lockPaymentTerm } from "../../lib/lock";
import { nextDocumentNumber } from "../../lib/documentNumber";
import { advanceProjectStatus } from "../../lib/projectStatus";
import {
  invoiceAmounts,
  invoiceBalance,
  isOverdue,
} from "../finance/finance.calc";
import type { InvoiceCreateBody, InvoiceUpdateBody } from "./invoice.schema";

type AuthUser = NonNullable<Request["user"]>;

export const invoiceInclude = {
  paymentTerm: { select: { id: true, sequence: true, name: true } },
  faktur: true,
  payments: { orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.InvoiceInclude;

type InvoiceFull = Prisma.InvoiceGetPayload<{ include: typeof invoiceInclude }>;

// Semua angka turunan (terbayar, sisa, status, overdue) dihitung di sini, tidak pernah disimpan.
// Generic <T> memungkinkan service pemanggil menambahkan relasi tambahan
// (misal: customer, project) tanpa kehilangan tipe.
export function serializeInvoice<T extends InvoiceFull>(inv: T) {
  const voided = inv.status === "VOID";
  const { paid, outstanding, status } = invoiceBalance(
    inv.total,
    inv.payments.map((p) => p.amount)
  );
  return {
    ...inv,
    amountPaid: paid.toFixed(2),
    outstanding: outstanding.toFixed(2),
    paymentStatus: voided ? null : status,
    overdue: isOverdue(inv.dueDate, outstanding, voided),
  };
}

export async function getFull(id: string) {
  return serializeInvoice(
    await prisma.invoice.findUniqueOrThrow({
      where: { id },
      include: invoiceInclude,
    })
  );
}

export async function listByProject(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!project) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
  const rows = await prisma.invoice.findMany({
    where: { projectId },
    orderBy: [{ paymentTerm: { sequence: "asc" } }, { createdAt: "asc" }],
    include: invoiceInclude,
  });
  return rows.map(serializeInvoice);
}

export async function create(
  projectId: string,
  input: InvoiceCreateBody,
  user: AuthUser
) {
  const id = await prisma.$transaction(async (tx) => {
    // Prevent concurrent requests from issuing two active invoices for one term.
    await lockPaymentTerm(tx, input.paymentTermId);
    const term = await tx.paymentTerm.findUnique({
      where: { id: input.paymentTermId },
      include: {
        mou: {
          select: {
            status: true,
            projectId: true,
            project: { select: { customerId: true } },
          },
        },
      },
    });
    if (!term || term.mou.projectId !== projectId) {
      throw new AppError(
        400,
        "Termin tidak valid untuk proyek ini",
        "INVALID_REFERENCE"
      );
    }
    if (term.mou.status !== "SIGNED") {
      throw new AppError(
        409,
        "Invoice hanya bisa diterbitkan dari MOU yang sudah ditandatangani.",
        "CONFLICT"
      );
    }
    const active = await tx.invoice.findFirst({
      where: { paymentTermId: term.id, status: "ISSUED" },
      select: { invoiceNumber: true },
    });
    if (active) {
      throw new AppError(
        409,
        `Termin ini sudah memiliki invoice aktif (${active.invoiceNumber}).`,
        "CONFLICT"
      );
    }

    const amounts = invoiceAmounts(term.amount, input.ppnRate);
    const invoiceNumber = await nextDocumentNumber(
      tx,
      "INV",
      input.invoiceDate
    );
    const created = await tx.invoice.create({
      data: {
        invoiceNumber,
        paymentTermId: term.id,
        projectId,
        customerId: term.mou.project.customerId,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        subtotal: amounts.subtotal,
        ppnRate: input.ppnRate,
        ppnAmount: amounts.ppnAmount,
        total: amounts.total,
        notes: input.notes,
      },
    });
    await tx.projectHistory.create({
      data: {
        projectId,
        userId: user.id,
        field: "invoice",
        newValue: invoiceNumber,
        note: `Termin ${term.sequence} (${term.name}) ditagih`,
      },
    });
    await advanceProjectStatus(
      tx,
      projectId,
      ["WON"],
      "IN_PROGRESS",
      user.id,
      "Otomatis: invoice pertama terbit"
    );
    return created.id;
  });
  return getFull(id);
}

export async function update(id: string, input: InvoiceUpdateBody) {
  const inv = await prisma.invoice.findUnique({ where: { id } });
  if (!inv) throw new AppError(404, "Invoice tidak ditemukan", "NOT_FOUND");
  if (inv.status === "VOID")
    throw new AppError(
      409,
      "Invoice yang di-void tidak bisa diubah.",
      "CONFLICT"
    );
  if (input.dueDate < inv.invoiceDate) {
    throw new AppError(
      400,
      "Jatuh tempo tidak boleh sebelum tanggal invoice",
      "VALIDATION_ERROR"
    );
  }
  await prisma.invoice.update({
    where: { id },
    data: { dueDate: input.dueDate, notes: input.notes },
  });
  return getFull(id);
}

export async function voidInvoice(id: string, reason: string, user: AuthUser) {
  await prisma.$transaction(async (tx) => {
    await lockInvoice(tx, id);
    const inv = await tx.invoice.findUnique({
      where: { id },
      include: { _count: { select: { payments: true } } },
    });
    if (!inv) throw new AppError(404, "Invoice tidak ditemukan", "NOT_FOUND");
    if (inv.status === "VOID")
      throw new AppError(409, "Invoice sudah di-void.", "CONFLICT");
    if (inv._count.payments > 0) {
      throw new AppError(
        409,
        "Invoice sudah memiliki pembayaran. Hapus pembayaran terlebih dahulu sebelum void.",
        "CONFLICT"
      );
    }
    await tx.invoice.update({ where: { id }, data: { status: "VOID" } });
    await tx.projectHistory.create({
      data: {
        projectId: inv.projectId,
        userId: user.id,
        field: "invoiceStatus",
        oldValue: "ISSUED",
        newValue: "VOID",
        note: `${inv.invoiceNumber}: ${reason}`,
      },
    });
  });
  return getFull(id);
}
