import { Prisma } from "@prisma/client";

export const projectInclude = {
  customer: {
    select: {
      id: true,
      companyName: true,
      contactPerson: true,
      phone: true,
      email: true,
    },
  },
  supplier: {
    select: {
      id: true,
      companyName: true,
      category: true,
      contactPerson: true,
      phone: true,
      email: true,
    },
  },
  mou: { select: { number: true, status: true, totalValue: true } },
  quotations: {
    where: { status: { not: "REJECTED" } },
    orderBy: { version: "desc" },
    take: 1,
    select: { number: true, version: true, amount: true },
  },
} satisfies Prisma.ProjectInclude;

export type ProjectWithRels = Prisma.ProjectGetPayload<{
  include: typeof projectInclude;
}>;
