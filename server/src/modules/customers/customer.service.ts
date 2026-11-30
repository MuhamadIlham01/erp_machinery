import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { skipTake } from "../../lib/pagination";
import { CustomerBody, CustomerListQuery } from "./customer.schema";

export async function list(q: CustomerListQuery) {
  const where: Prisma.CustomerWhereInput = {
    ...(q.industry ? { industry: q.industry } : {}),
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
    prisma.customer.findMany({
      where,
      orderBy: {
        [q.sortBy]: q.sortOrder,
      } as Prisma.CustomerOrderByWithRelationInput,
      ...skipTake(q),
      include: { _count: { select: { projects: true } } },
    }),
    prisma.customer.count({ where }),
  ]);
  return { items, total };
}

export const options = () =>
  prisma.customer.findMany({
    select: { id: true, companyName: true },
    orderBy: { companyName: "asc" },
    take: 1000,
  });

export async function industries() {
  const rows = await prisma.customer.findMany({
    where: { industry: { not: null } },
    distinct: ["industry"],
    select: { industry: true },
    orderBy: { industry: "asc" },
  });
  return rows.map((r) => r.industry as string);
}

export async function getById(id: string) {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { _count: { select: { projects: true } } },
  });
  if (!customer)
    throw new AppError(404, "Customer tidak ditemukan", "NOT_FOUND");
  return customer;
}

export const create = (input: CustomerBody) =>
  prisma.customer.create({ data: input });

export async function update(id: string, input: CustomerBody) {
  await getById(id);
  return prisma.customer.update({ where: { id }, data: input });
}

export async function remove(id: string) {
  await getById(id);
  const projects = await prisma.project.count({ where: { customerId: id } });
  if (projects > 0) {
    throw new AppError(
      409,
      `Customer tidak bisa dihapus karena masih memiliki ${projects} proyek.`,
      "IN_USE",
    );
  }
  await prisma.customer.delete({ where: { id } });
}
