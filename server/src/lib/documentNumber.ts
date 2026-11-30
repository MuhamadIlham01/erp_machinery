import { Prisma } from "@prisma/client";

export type DocType = "PRJ" | "QUO" | "MOU" | "INV";

// Harus dipanggil di dalam prisma.$transaction agar nomor tidak bentrok.
export async function nextDocumentNumber(
  tx: Prisma.TransactionClient,
  type: DocType,
  date = new Date(),
) {
  const year = date.getFullYear();
  const counter = await tx.documentCounter.upsert({
    where: { type_year: { type, year } },
    create: { type, year, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });
  return `${type}-${year}-${String(counter.lastNumber).padStart(4, "0")}`;
}
