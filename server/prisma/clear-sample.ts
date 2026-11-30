import "dotenv/config";
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const TAG = "[SAMPLE]";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Tidak boleh dijalankan di production.");
  const files: string[] = [];

  await prisma.$transaction(async (tx) => {
    const customers = await tx.customer.findMany({ where: { companyName: { startsWith: TAG } }, select: { id: true } });
    const suppliers = await tx.supplier.findMany({ where: { companyName: { startsWith: TAG } }, select: { id: true } });
    const cIds = customers.map((c) => c.id);
    const sIds = suppliers.map((s) => s.id);

    const projects = await tx.project.findMany({ where: { customerId: { in: cIds } }, select: { id: true, name: true } });
    const foreign = projects.filter((p) => !p.name.startsWith(TAG));
    if (foreign.length > 0) {
      throw new Error(`Dibatalkan: ${foreign.length} proyek asli masih memakai customer [SAMPLE] (mis. "${foreign[0].name}"). Pindahkan customernya dulu.`);
    }
    const pIds = projects.map((p) => p.id);

    const expIds = (
      await tx.expense.findMany({
        where: { OR: [{ projectId: { in: pIds } }, { supplierId: { in: sIds } }, { name: { startsWith: TAG } }] },
        select: { id: true },
      })
    ).map((e) => e.id);
    await tx.expensePayment.deleteMany({ where: { expenseId: { in: expIds } } });
    await tx.expense.deleteMany({ where: { id: { in: expIds } } });

    const invIds = (await tx.invoice.findMany({ where: { projectId: { in: pIds } }, select: { id: true } })).map((i) => i.id);
    await tx.payment.deleteMany({ where: { invoiceId: { in: invIds } } });
    await tx.faktur.deleteMany({ where: { invoiceId: { in: invIds } } });
    await tx.invoice.deleteMany({ where: { id: { in: invIds } } });

    const mouIds = (await tx.mou.findMany({ where: { projectId: { in: pIds } }, select: { id: true } })).map((m) => m.id);
    const atts = await tx.mouAttachment.findMany({ where: { mouId: { in: mouIds } }, select: { storedName: true } });
    files.push(...atts.map((a) => a.storedName));
    await tx.mouAttachment.deleteMany({ where: { mouId: { in: mouIds } } });
    await tx.paymentTerm.deleteMany({ where: { mouId: { in: mouIds } } });
    await tx.mou.deleteMany({ where: { id: { in: mouIds } } });

    await tx.quotation.deleteMany({ where: { projectId: { in: pIds } } });
    await tx.project.deleteMany({ where: { id: { in: pIds } } }); // riwayat ikut terhapus
    await tx.supplier.deleteMany({ where: { id: { in: sIds } } });
    await tx.customer.deleteMany({ where: { id: { in: cIds } } });
  });

  const dir = path.resolve(process.env.UPLOAD_DIR ?? "uploads");
  for (const f of files) await fs.promises.unlink(path.join(dir, f)).catch(() => {});
  console.log("Data contoh dihapus.");
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());