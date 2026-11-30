import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { skipTake } from "../../lib/pagination";
import { SupplierBody, SupplierListQuery } from "./supplier.schema";

export async function list(q: SupplierListQuery) {
  const where: Prisma.SupplierWhereInput = {
    ...(q.category ? { category: q.category } : {}),
    ...(q.search
      ? {
          OR: [
            { companyName: { contains: q.search, mode: "insensitive" } },
            { contactPerson: { contains: q.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.supplier.findMany({
      where,
      orderBy: {
        [q.sortBy]: q.sortOrder,
      } as Prisma.SupplierOrderByWithRelationInput,
      ...skipTake(q),
      include: { _count: { select: { projects: true } } },
    }),
    prisma.supplier.count({ where }),
  ]);
  return { items, total };
}

export const options = () =>
  prisma.supplier.findMany({
    select: { id: true, companyName: true },
    orderBy: { companyName: "asc" },
    take: 1000,
  });

export async function getById(id: string) {
  const supplier = await prisma.supplier.findUnique({
    where: { id },
    include: { _count: { select: { projects: true } } },
  });
  if (!supplier)
    throw new AppError(404, "Supplier tidak ditemukan", "NOT_FOUND");
  return supplier;
}

export const create = (input: SupplierBody) =>
  prisma.supplier.create({ data: input });

export async function update(id: string, input: SupplierBody) {
  await getById(id);
  return prisma.supplier.update({ where: { id }, data: input });
}

export async function remove(id: string) {
  await getById(id);
  const [projects, expenses] = await Promise.all([
    prisma.project.count({ where: { supplierId: id } }),
    prisma.expense.count({ where: { supplierId: id } }),
  ]);
  const used = [
    projects > 0 && `${projects} proyek`,
    expenses > 0 && `${expenses} pengeluaran`,
  ].filter(Boolean);
  if (used.length) {
    throw new AppError(
      409,
      `Supplier tidak bisa dihapus karena masih terkait dengan ${used.join(" dan ")}.`,
      "IN_USE",
    );
  }
  await prisma.supplier.delete({ where: { id } });
}
