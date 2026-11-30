import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { lockExpense } from "../../lib/lock";
import { expenseIdsByStatus } from "../../lib/paymentFilter";
import { skipTake } from "../../lib/pagination";
import { invoiceBalance } from "../finance/finance.calc";
import { PaymentBody } from "../invoices/invoice.schema";
import { ExpenseBody, ExpenseListQuery } from "./expense.schema";

const include = {
  project: { select: { id: true, code: true, name: true } },
  supplier: { select: { id: true, companyName: true } },
  payments: { orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.ExpenseInclude;

type ExpenseFull = Prisma.ExpenseGetPayload<{ include: typeof include }>;

function serialize(e: ExpenseFull) {
  const { paid, outstanding, status } = invoiceBalance(e.amount, e.payments.map((p) => p.amount));
  return { ...e, amountPaid: paid.toFixed(2), outstanding: outstanding.toFixed(2), paymentStatus: status };
}

async function getFull(id: string) {
  return serialize(await prisma.expense.findUniqueOrThrow({ where: { id }, include }));
}

async function assertRefs(projectId: string | null, supplierId: string | null) {
  if (projectId && !(await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } }))) {
    throw new AppError(400, "Proyek tidak ditemukan", "INVALID_REFERENCE");
  }
  if (supplierId && !(await prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true } }))) {
    throw new AppError(400, "Supplier tidak ditemukan", "INVALID_REFERENCE");
  }
}

export async function list(q: ExpenseListQuery) {
  const ids = q.paymentStatus ? await expenseIdsByStatus(q.paymentStatus) : null;
  const where: Prisma.ExpenseWhereInput = {
    ...(ids ? { id: { in: ids } } : {}),
    ...(q.category ? { category: q.category } : {}),
    ...(q.supplierId ? { supplierId: q.supplierId } : {}),
    ...(q.projectId ? { projectId: q.projectId } : {}),
    ...(q.search ? { name: { contains: q.search, mode: "insensitive" } } : {}),
    ...(q.dateFrom || q.dateTo
      ? {
          transactionDate: {
            ...(q.dateFrom ? { gte: new Date(q.dateFrom) } : {}),
            ...(q.dateTo ? { lte: new Date(q.dateTo) } : {}),
          },
        }
      : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.expense.findMany({
      where,
      orderBy: { [q.sortBy]: q.sortOrder } as Prisma.ExpenseOrderByWithRelationInput,
      ...skipTake(q),
      include,
    }),
    prisma.expense.count({ where }),
  ]);
  return { items: rows.map(serialize), total };
}

export async function get(id: string) {
  const e = await prisma.expense.findUnique({ where: { id }, include });
  if (!e) throw new AppError(404, "Pengeluaran tidak ditemukan", "NOT_FOUND");
  return serialize(e);
}

export async function create(input: ExpenseBody) {
  await assertRefs(input.projectId, input.supplierId);
  const created = await prisma.expense.create({ data: input });
  return getFull(created.id);
}

export async function update(id: string, input: ExpenseBody) {
  await assertRefs(input.projectId, input.supplierId);
  await prisma.$transaction(async (tx) => {
    await lockExpense(tx, id);
    const e = await tx.expense.findUnique({ where: { id }, include: { payments: { select: { amount: true } } } });
    if (!e) throw new AppError(404, "Pengeluaran tidak ditemukan", "NOT_FOUND");
    const { paid } = invoiceBalance(e.amount, e.payments.map((p) => p.amount));
    if (new Prisma.Decimal(input.amount).lt(paid)) {
      throw new AppError(
        400,
        `Nilai pengeluaran tidak boleh di bawah jumlah yang sudah dibayar (Rp ${Number(paid).toLocaleString("id-ID")}).`,
        "VALIDATION_ERROR",
      );
    }
    await tx.expense.update({ where: { id }, data: input });
  });
  return getFull(id);
}

export async function remove(id: string) {
  const e = await prisma.expense.findUnique({ where: { id }, include: { _count: { select: { payments: true } } } });
  if (!e) throw new AppError(404, "Pengeluaran tidak ditemukan", "NOT_FOUND");
  if (e._count.payments > 0) {
    throw new AppError(409, "Pengeluaran sudah memiliki pembayaran. Hapus pembayaran terlebih dahulu.", "CONFLICT");
  }
  await prisma.expense.delete({ where: { id } });
}

export async function recordPayment(expenseId: string, input: PaymentBody) {
  await prisma.$transaction(async (tx) => {
    await lockExpense(tx, expenseId);
    const e = await tx.expense.findUnique({ where: { id: expenseId }, include: { payments: { select: { amount: true } } } });
    if (!e) throw new AppError(404, "Pengeluaran tidak ditemukan", "NOT_FOUND");
    const { outstanding } = invoiceBalance(e.amount, e.payments.map((p) => p.amount));
    if (new Prisma.Decimal(input.amount).gt(outstanding)) {
      throw new AppError(400, `Pembayaran melebihi sisa (Rp ${Number(outstanding).toLocaleString("id-ID")}).`, "OVERPAYMENT");
    }
    await tx.expensePayment.create({ data: { expenseId, ...input } });
  });
  return getFull(expenseId);
}

export async function removePayment(id: string) {
  const p = await prisma.expensePayment.findUnique({ where: { id }, select: { expenseId: true } });
  if (!p) throw new AppError(404, "Pembayaran tidak ditemukan", "NOT_FOUND");
  await prisma.$transaction(async (tx) => {
    await lockExpense(tx, p.expenseId);
    await tx.expensePayment.deleteMany({ where: { id } });
  });
}

export const options = () =>
  prisma.project.findMany({ select: { id: true, code: true, name: true }, orderBy: { createdAt: "desc" }, take: 1000 });