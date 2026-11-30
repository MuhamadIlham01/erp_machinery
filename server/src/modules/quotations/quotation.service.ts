import { Request } from "express";
import { Prisma, QuotationStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { nextDocumentNumber } from "../../lib/documentNumber";
import { advanceProjectStatus } from "../../lib/projectStatus";
import { QuotationBody } from "./quotation.schema";

type AuthUser = NonNullable<Request["user"]>;

const include = {
  mou: { select: { id: true, number: true } },
} satisfies Prisma.QuotationInclude;
const EDITABLE: QuotationStatus[] = ["DRAFT", "SENT"];

export async function listByProject(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!project) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
  return prisma.quotation.findMany({
    where: { projectId },
    orderBy: { version: "desc" },
    include,
  });
}

export async function create(
  projectId: string,
  input: QuotationBody,
  user: AuthUser,
) {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.findUnique({
      where: { id: projectId },
      select: { id: true, mou: { select: { status: true } } },
    });
    if (!project)
      throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
    if (project.mou?.status === "SIGNED") {
      throw new AppError(
        409,
        "Proyek sudah memiliki MOU yang ditandatangani. Penawaran baru tidak bisa dibuat.",
        "CONFLICT",
      );
    }

    const last = await tx.quotation.aggregate({
      where: { projectId },
      _max: { version: true },
    });
    const version = (last._max.version ?? 0) + 1;
    const number = await nextDocumentNumber(tx, "QUO");

    const created = await tx.quotation.create({
      data: { number, projectId, version, ...input },
      include,
    });
    await tx.projectHistory.create({
      data: {
        projectId,
        userId: user.id,
        field: "quotation",
        newValue: number,
        note: `Penawaran versi ${version} dibuat`,
      },
    });

    if (version === 1) {
      await advanceProjectStatus(
        tx,
        projectId,
        ["LEAD"],
        "QUOTATION",
        user.id,
        "Otomatis: penawaran pertama dibuat",
      );
    } else {
      await advanceProjectStatus(
        tx,
        projectId,
        ["LEAD", "QUOTATION"],
        "NEGOTIATION",
        user.id,
        `Otomatis: penawaran direvisi (v${version})`,
      );
    }
    return created;
  });
}

export async function update(id: string, input: QuotationBody, user: AuthUser) {
  return prisma.$transaction(async (tx) => {
    const q = await tx.quotation.findUnique({ where: { id } });
    if (!q) throw new AppError(404, "Penawaran tidak ditemukan", "NOT_FOUND");
    if (!EDITABLE.includes(q.status)) {
      throw new AppError(
        409,
        "Hanya penawaran berstatus Draft atau Terkirim yang bisa diubah. Buat versi baru untuk revisi.",
        "CONFLICT",
      );
    }
    const updated = await tx.quotation.update({
      where: { id },
      data: input,
      include,
    });

    const oldAmount = q.amount.toFixed(2);
    const newAmount = new Prisma.Decimal(input.amount).toFixed(2);
    if (oldAmount !== newAmount) {
      await tx.projectHistory.create({
        data: {
          projectId: q.projectId,
          userId: user.id,
          field: "quotationAmount",
          oldValue: oldAmount,
          newValue: newAmount,
          note: `Penawaran ${q.number}`,
        },
      });
    }
    return updated;
  });
}

export async function setStatus(
  id: string,
  status: QuotationStatus,
  user: AuthUser,
) {
  return prisma.$transaction(async (tx) => {
    const q = await tx.quotation.findUnique({ where: { id }, include });
    if (!q) throw new AppError(404, "Penawaran tidak ditemukan", "NOT_FOUND");
    if (q.mou) {
      throw new AppError(
        409,
        `Penawaran ini sudah dipakai ${q.mou.number}, statusnya tidak bisa diubah.`,
        "CONFLICT",
      );
    }
    if (q.status === status) return q;

    const updated = await tx.quotation.update({
      where: { id },
      data: { status },
      include,
    });
    await tx.projectHistory.create({
      data: {
        projectId: q.projectId,
        userId: user.id,
        field: "quotationStatus",
        oldValue: q.status,
        newValue: status,
        note: q.number,
      },
    });
    return updated;
  });
}

export async function remove(id: string, user: AuthUser) {
  await prisma.$transaction(async (tx) => {
    const q = await tx.quotation.findUnique({ where: { id }, include });
    if (!q) throw new AppError(404, "Penawaran tidak ditemukan", "NOT_FOUND");
    if (q.mou)
      throw new AppError(
        409,
        `Penawaran ini sudah dipakai ${q.mou.number} dan tidak bisa dihapus.`,
        "IN_USE",
      );
    await tx.quotation.delete({ where: { id } });
    await tx.projectHistory.create({
      data: {
        projectId: q.projectId,
        userId: user.id,
        field: "quotation",
        oldValue: q.number,
        note: "Penawaran dihapus",
      },
    });
  });
}
