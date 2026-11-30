import type { Request } from "express";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { nextDocumentNumber } from "../../lib/documentNumber";
import { skipTake } from "../../lib/pagination";
import { serializeProject } from "./project.serializer";
import type { ProjectWithRels } from "./project.types";
import { projectInclude } from "./project.types";
import type {
  ProjectBody,
  ProjectCreateBody,
  ProjectListQuery,
  StatusBody,
} from "./project.schema";
import { financialsForProjects } from "../finance/finance.queries";

type AuthUser = NonNullable<Request["user"]>;

// ---------- Riwayat perubahan ----------
const fmtDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const trunc = (s: string | null) =>
  s && s.length > 200 ? `${s.slice(0, 200)}…` : s;

const tracked: { field: string; get: (p: ProjectWithRels) => string | null }[] =
  [
    { field: "name", get: (p) => p.name },
    { field: "customer", get: (p) => p.customer.companyName },
    { field: "supplier", get: (p) => p.supplier?.companyName ?? null },
    { field: "transactionType", get: (p) => p.transactionType },
    { field: "status", get: (p) => p.status },
    { field: "sellingPrice", get: (p) => p.sellingPrice.toFixed(2) },
    {
      field: "estimatedPurchaseCost",
      get: (p) => p.estimatedPurchaseCost.toFixed(2),
    },
    {
      field: "estimatedAdditionalCosts",
      get: (p) => p.estimatedAdditionalCosts.toFixed(2),
    },
    {
      field: "expectedDeliveryDate",
      get: (p) => fmtDate(p.expectedDeliveryDate),
    },
    { field: "description", get: (p) => p.description },
    { field: "notes", get: (p) => p.notes },
  ];

// Field yang tidak boleh terlihat oleh USER
const HIDDEN_FOR_USER = ["estimatedPurchaseCost", "estimatedAdditionalCosts"];

async function assertRefs(
  tx: Prisma.TransactionClient,
  customerId: string,
  supplierId: string | null,
) {
  const customer = await tx.customer.findUnique({
    where: { id: customerId },
    select: { id: true },
  });
  if (!customer)
    throw new AppError(400, "Customer tidak ditemukan", "INVALID_REFERENCE");
  if (supplierId) {
    const supplier = await tx.supplier.findUnique({
      where: { id: supplierId },
      select: { id: true },
    });
    if (!supplier)
      throw new AppError(400, "Supplier tidak ditemukan", "INVALID_REFERENCE");
  }
}

// ---------- Query ----------
export async function list(q: ProjectListQuery, role: Role) {
  const where: Prisma.ProjectWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.transactionType ? { transactionType: q.transactionType } : {}),
    ...(q.customerId ? { customerId: q.customerId } : {}),
    ...(q.supplierId ? { supplierId: q.supplierId } : {}),
    ...(q.search
      ? {
          OR: [
            { name: { contains: q.search, mode: "insensitive" } },
            { code: { contains: q.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      orderBy: {
        [q.sortBy]: q.sortOrder,
      } as Prisma.ProjectOrderByWithRelationInput,
      ...skipTake(q),
      include: projectInclude,
    }),
    prisma.project.count({ where }),
  ]);

  const fin = await financialsForProjects(rows.map((r) => r.id));
  return {
    items: rows.map((p) => ({
      ...serializeProject(p, role),
      ...fin.get(p.id)!,
    })),
    total,
  };
}

export async function getById(id: string, role: Role) {
  const project = await prisma.project.findUnique({
    where: { id },
    include: projectInclude,
  });
  if (!project) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");

  const fin = await financialsForProjects([id]);
  return { ...serializeProject(project, role), ...fin.get(id)! };
}

export async function history(projectId: string, role: Role) {
  const exists = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });
  if (!exists) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");

  const rows = await prisma.projectHistory.findMany({
    where: {
      projectId,
      ...(role !== "ADMIN" ? { field: { notIn: HIDDEN_FOR_USER } } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  const userIds = [
    ...new Set(rows.map((r) => r.userId).filter((x): x is string => !!x)),
  ];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  });
  const names = new Map(users.map((u) => [u.id, u.name]));
  return rows.map((r) => ({
    ...r,
    userName: r.userId ? (names.get(r.userId) ?? null) : null,
  }));
}

// ---------- Mutasi ----------
export async function create(input: ProjectCreateBody, user: AuthUser) {
  const isAdmin = user.role === "ADMIN";
  const project = await prisma.$transaction(async (tx) => {
    await assertRefs(tx, input.customerId, input.supplierId);
    const code = await nextDocumentNumber(tx, "PRJ");
    const created = await tx.project.create({
      data: {
        code,
        name: input.name,
        customerId: input.customerId,
        supplierId: input.supplierId,
        transactionType: input.transactionType,
        description: input.description,
        sellingPrice: input.sellingPrice,
        estimatedPurchaseCost: isAdmin
          ? (input.estimatedPurchaseCost ?? "0")
          : "0",
        estimatedAdditionalCosts: isAdmin
          ? (input.estimatedAdditionalCosts ?? "0")
          : "0",
        status: input.status ?? "LEAD",
        expectedDeliveryDate: input.expectedDeliveryDate,
        notes: input.notes,
      },
      include: projectInclude,
    });
    await tx.projectHistory.create({
      data: {
        projectId: created.id,
        userId: user.id,
        field: "created",
        newValue: code,
        note: "Proyek dibuat",
      },
    });
    return created;
  });
  return serializeProject(project, user.role);
}

export async function update(id: string, input: ProjectBody, user: AuthUser) {
  const isAdmin = user.role === "ADMIN";
  const after = await prisma.$transaction(async (tx) => {
    const before = await tx.project.findUnique({
      where: { id },
      include: projectInclude,
    });
    if (!before) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
    await assertRefs(tx, input.customerId, input.supplierId);

    const data: Prisma.ProjectUncheckedUpdateInput = {
      name: input.name,
      customerId: input.customerId,
      supplierId: input.supplierId,
      transactionType: input.transactionType,
      description: input.description,
      sellingPrice: input.sellingPrice,
      expectedDeliveryDate: input.expectedDeliveryDate,
      notes: input.notes,
      // Biaya hanya boleh diubah ADMIN
      ...(isAdmin && input.estimatedPurchaseCost !== undefined
        ? { estimatedPurchaseCost: input.estimatedPurchaseCost }
        : {}),
      ...(isAdmin && input.estimatedAdditionalCosts !== undefined
        ? { estimatedAdditionalCosts: input.estimatedAdditionalCosts }
        : {}),
    };
    const updated = await tx.project.update({
      where: { id },
      data,
      include: projectInclude,
    });

    const changes = tracked
      .map((t) => ({
        field: t.field,
        oldValue: t.get(before),
        newValue: t.get(updated),
      }))
      .filter((c) => c.oldValue !== c.newValue);
    if (changes.length) {
      await tx.projectHistory.createMany({
        data: changes.map((c) => ({
          projectId: id,
          userId: user.id,
          field: c.field,
          oldValue: trunc(c.oldValue),
          newValue: trunc(c.newValue),
        })),
      });
    }
    return updated;
  });
  return serializeProject(after, user.role);
}

export async function updateStatus(
  id: string,
  input: StatusBody,
  user: AuthUser,
) {
  const after = await prisma.$transaction(async (tx) => {
    const before = await tx.project.findUnique({
      where: { id },
      include: projectInclude,
    });
    if (!before) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");
    if (before.status === input.status) return before;

    const updated = await tx.project.update({
      where: { id },
      data: { status: input.status },
      include: projectInclude,
    });
    await tx.projectHistory.create({
      data: {
        projectId: id,
        userId: user.id,
        field: "status",
        oldValue: before.status,
        newValue: input.status,
        note: input.note,
      },
    });
    return updated;
  });
  return serializeProject(after, user.role);
}

export async function remove(id: string) {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      mou: { select: { id: true } },
      _count: { select: { quotations: true, invoices: true, expenses: true } },
    },
  });
  if (!project) throw new AppError(404, "Proyek tidak ditemukan", "NOT_FOUND");

  const used = [
    project._count.quotations > 0 && `${project._count.quotations} penawaran`,
    project.mou && "1 MOU",
    project._count.invoices > 0 && `${project._count.invoices} invoice`,
    project._count.expenses > 0 && `${project._count.expenses} pengeluaran`,
  ].filter(Boolean);
  if (used.length) {
    throw new AppError(
      409,
      `Proyek tidak bisa dihapus karena memiliki ${used.join(
        ", ",
      )}. Ubah status menjadi Lost jika proyek dibatalkan.`,
      "IN_USE",
    );
  }
  await prisma.project.delete({ where: { id } }); // riwayat ikut terhapus (cascade)
}

export const options = () =>
  prisma.project.findMany({
    select: { id: true, code: true, name: true },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });