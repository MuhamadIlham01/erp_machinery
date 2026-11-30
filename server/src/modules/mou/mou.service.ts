import type { Request } from "express";
import { MouStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { nextDocumentNumber } from "../../lib/documentNumber";
import { advanceProjectStatus } from "../../lib/projectStatus";
import type { MouBody, MouStatusBody, TermsBody } from "./mou.schema";

type AuthUser = NonNullable<Request["user"]>;

const include = {
  quotation: {
    select: { id: true, number: true, version: true, amount: true },
  },
  terms: {
    orderBy: { sequence: "asc" },
    include: {
      invoices: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, invoiceNumber: true, status: true },
      },
    },
  },
  attachments: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.MouInclude;

type MouFull = Prisma.MouGetPayload<{ include: typeof include }>;

const sum = (amounts: Prisma.Decimal[]) =>
  amounts.reduce((s, a) => s.plus(a), new Prisma.Decimal(0));

function withTotals(mou: MouFull) {
  const total = sum(mou.terms.map((t) => t.amount));
  return {
    ...mou,
    // API tetap mengirim `invoice` (invoice terbaru pada termin, bisa berstatus VOID)
    terms: mou.terms.map(({ invoices, ...t }) => ({
      ...t,
      invoice: invoices[0] ?? null,
    })),
    termsTotal: total.toFixed(2),
    termsBalanced: mou.terms.length > 0 && total.equals(mou.totalValue),
  };
}

export async function getFull(id: string) {
  return withTotals(
    await prisma.mou.findUniqueOrThrow({ where: { id }, include }),
  );
}

async function assertQuotation(
  tx: Prisma.TransactionClient,
  projectId: string,
  quotationId: string,
  currentMouId: string | null,
) {
  const q = await tx.quotation.findUnique({
    where: { id: quotationId },
    include: { mou: { select: { id: true } } },
  });
  if (!q || q.projectId !== projectId)
    throw new AppError(
      400,
      "Penawaran tidak valid untuk proyek ini",
      "INVALID_REFERENCE",
    );
  if (q.status === "REJECTED")
    throw new AppError(
      400,
      "Penawaran yang ditolak tidak bisa dipakai untuk MOU",
      "INVALID_REFERENCE",
    );
  if (q.mou && q.mou.id !== currentMouId)
    throw new AppError(409, "Penawaran ini sudah dipakai MOU lain", "CONFLICT");
}

export async function getByProject(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!project) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
  const mou = await prisma.mou.findUnique({
    where: { projectId },
    include,
  });
  return mou ? withTotals(mou) : null;
}

export async function create(
  projectId: string,
  input: MouBody,
  user: AuthUser,
) {
  const id = await prisma.$transaction(async (tx) => {
    const project = await tx.project.findUnique({
      where: { id: projectId },
      select: { id: true, mou: { select: { id: true } } },
    });
    if (!project)
      throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
    if (project.mou)
      throw new AppError(409, "Proyek ini sudah memiliki MOU.", "CONFLICT");
    if (input.quotationId)
      await assertQuotation(tx, projectId, input.quotationId, null);

    const number = await nextDocumentNumber(tx, "MOU");
    const created = await tx.mou.create({
      data: {
        number,
        projectId,
        ...input,
      },
    });
    await tx.projectHistory.create({
      data: {
        projectId,
        userId: user.id,
        field: "mou",
        newValue: number,
        note: "MOU dibuat",
      },
    });
    return created.id;
  });
  return getFull(id);
}

export async function update(id: string, input: MouBody) {
  await prisma.$transaction(async (tx) => {
    const mou = await tx.mou.findUnique({ where: { id } });
    if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");

    // Setelah ditandatangani/dibatalkan hanya catatan yang boleh diubah.
    if (mou.status === "SIGNED" || mou.status === "CANCELLED") {
      await tx.mou.update({ where: { id }, data: { notes: input.notes } });
      return;
    }
    if (input.quotationId)
      await assertQuotation(tx, mou.projectId, input.quotationId, id);
    await tx.mou.update({
      where: { id },
      data: input,
    });
  });
  return getFull(id);
}

export async function replaceTerms(id: string, input: TermsBody) {
  await prisma.$transaction(async (tx) => {
    const mou = await tx.mou.findUnique({
      where: { id },
      include: {
        terms: { select: { _count: { select: { invoices: true } } } },
      },
    });
    if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");
    if (mou.status === "CANCELLED")
      throw new AppError(
        409,
        "MOU yang dibatalkan tidak bisa diubah.",
        "CONFLICT",
      );
    if (mou.terms.some((t) => t._count.invoices > 0)) {
      throw new AppError(
        409,
        "Termin tidak bisa diubah karena sudah ada invoice.",
        "CONFLICT",
      );
    }
    if (input.terms.length === 0 && mou.status === "SIGNED") {
      throw new AppError(
        409,
        "MOU yang sudah ditandatangani harus memiliki termin.",
        "CONFLICT",
      );
    }

    if (input.terms.length > 0) {
      const total = sum(input.terms.map((t) => new Prisma.Decimal(t.amount)));
      if (!total.equals(mou.totalValue)) {
        throw new AppError(
          400,
          `Jumlah termin (${total.toFixed(
            2,
          )}) harus sama dengan nilai MOU (${mou.totalValue.toFixed(2)}).`,
          "VALIDATION_ERROR",
        );
      }
    }

    await tx.paymentTerm.deleteMany({ where: { mouId: id } });
    if (input.terms.length > 0) {
      await tx.paymentTerm.createMany({
        data: input.terms.map((t, i) => ({
          mouId: id,
          sequence: i + 1,
          name: t.name,
          amount: t.amount,
          percentage: new Prisma.Decimal(t.amount)
            .div(mou.totalValue)
            .times(100)
            .toDecimalPlaces(2)
            .toFixed(2),
          plannedDueDate: t.plannedDueDate,
          timing: t.timing,
        })),
      });
    }
  });
  return getFull(id);
}

const transitions: Record<MouStatus, MouStatus[]> = {
  DRAFT: ["REVIEW", "SIGNED", "CANCELLED"],
  REVIEW: ["DRAFT", "SIGNED", "CANCELLED"],
  SIGNED: ["CANCELLED"],
  CANCELLED: ["DRAFT"],
};

export async function setStatus(
  id: string,
  input: MouStatusBody,
  user: AuthUser,
) {
  await prisma.$transaction(async (tx) => {
    const mou = await tx.mou.findUnique({
      where: { id },
      include: { terms: { select: { amount: true } } },
    });
    if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");
    if (mou.status === input.status) return;
    if (!transitions[mou.status].includes(input.status)) {
      throw new AppError(
        409,
        `Status MOU tidak bisa diubah dari ${mou.status} ke ${input.status}.`,
        "CONFLICT",
      );
    }

    if (input.status === "SIGNED") {
      const total = sum(mou.terms.map((t) => t.amount));
      if (mou.terms.length === 0 || !total.equals(mou.totalValue)) {
        throw new AppError(
          409,
          "Atur termin pembayaran dan pastikan jumlahnya sama dengan nilai MOU sebelum menandatangani.",
          "CONFLICT",
        );
      }
    }
    if (input.status === "CANCELLED") {
      const issued = await tx.invoice.count({
        where: { projectId: mou.projectId, status: "ISSUED" },
      });
      if (issued > 0) {
        throw new AppError(
          409,
          `MOU tidak bisa dibatalkan karena sudah ada ${issued} invoice aktif. Void invoice terlebih dahulu.`,
          "CONFLICT",
        );
      }
    }

    await tx.mou.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.status === "SIGNED"
          ? { signedDate: input.signedDate ?? new Date() }
          : {}),
        ...(input.status === "DRAFT" ? { signedDate: null } : {}),
      },
    });
    await tx.projectHistory.create({
      data: {
        projectId: mou.projectId,
        userId: user.id,
        field: "mouStatus",
        oldValue: mou.status,
        newValue: input.status,
        note: mou.number,
      },
    });

    if (input.status === "SIGNED") {
      if (mou.quotationId) {
        await tx.quotation.updateMany({
          where: { id: mou.quotationId, status: { not: "ACCEPTED" } },
          data: { status: "ACCEPTED" },
        });
      }
      await advanceProjectStatus(
        tx,
        mou.projectId,
        ["LEAD", "QUOTATION", "NEGOTIATION"],
        "WON",
        user.id,
        "Otomatis: MOU ditandatangani",
      );
    }
  });
  return getFull(id);
}

export async function remove(id: string, user: AuthUser) {
  await prisma.$transaction(async (tx) => {
    const mou = await tx.mou.findUnique({ where: { id } });
    if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");
    if (mou.status === "SIGNED") {
      throw new AppError(
        409,
        "MOU yang sudah ditandatangani tidak bisa dihapus. Batalkan terlebih dahulu.",
        "CONFLICT",
      );
    }
    const invoices = await tx.invoice.count({
      where: { projectId: mou.projectId },
    });
    if (invoices > 0)
      throw new AppError(
        409,
        "MOU tidak bisa dihapus karena proyek sudah memiliki invoice.",
        "IN_USE",
      );

    const files = await tx.mouAttachment.count({ where: { mouId: id } });
    if (files > 0)
      throw new AppError(
        409,
        "MOU masih memiliki file lampiran. Hapus lampiran terlebih dahulu.",
        "IN_USE",
      );

    await tx.paymentTerm.deleteMany({ where: { mouId: id } });
    await tx.mou.delete({ where: { id } });
    await tx.projectHistory.create({
      data: {
        projectId: mou.projectId,
        userId: user.id,
        field: "mou",
        oldValue: mou.number,
        note: "MOU dihapus",
      },
    });
  });
}