import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";
import type {
  ExpenseCategory,
  ProjectStatus,
  QuotationStatus,
  TransactionType,
} from "@prisma/client";
import { nextDocumentNumber } from "../src/lib/documentNumber";
import { invoiceAmounts } from "../src/modules/finance/finance.calc";

const prisma = new PrismaClient();
const TAG = "[SAMPLE]";
const D = (n: number | string) => new Prisma.Decimal(n);
const today = new Date(
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }),
);
const ago = (days: number) => new Date(today.getTime() - days * 86_400_000);

type Tx = Prisma.TransactionClient;
type Pay = { frac: number; ago: number };

async function project(
  tx: Tx,
  name: string,
  p: {
    customerId: string;
    supplierId?: string;
    type: TransactionType;
    status: ProjectStatus;
    price: number;
    purchase: number;
    extra: number;
    created: number;
  },
) {
  const code = await nextDocumentNumber(tx, "PRJ", ago(p.created));
  const row = await tx.project.create({
    data: {
      code,
      name: `${TAG} ${name}`,
      customerId: p.customerId,
      supplierId: p.supplierId,
      transactionType: p.type,
      sellingPrice: D(p.price),
      estimatedPurchaseCost: D(p.purchase),
      estimatedAdditionalCosts: D(p.extra),
      status: p.status,
      createdAt: ago(p.created),
    },
  });
  await tx.projectHistory.create({
    data: {
      projectId: row.id,
      field: "created",
      newValue: code,
      note: "Proyek dibuat (data contoh)",
      createdAt: ago(p.created),
    },
  });
  return row;
}

async function quotation(
  tx: Tx,
  projectId: string,
  version: number,
  amount: number,
  daysAgo: number,
  status: QuotationStatus,
) {
  return tx.quotation.create({
    data: {
      number: await nextDocumentNumber(tx, "QUO", ago(daysAgo)),
      projectId,
      version,
      quotationDate: ago(daysAgo),
      amount: D(amount),
      status,
    },
  });
}

async function mou(
  tx: Tx,
  projectId: string,
  total: number,
  signedAgo: number,
  terms: { name: string; pct: number; timing: string }[],
  quotationId?: string,
) {
  const row = await tx.mou.create({
    data: {
      number: await nextDocumentNumber(tx, "MOU", ago(signedAgo)),
      projectId,
      quotationId,
      totalValue: D(total),
      status: "SIGNED",
      signedDate: ago(signedAgo),
      notes: "Data contoh",
    },
  });
  let used = D(0);
  const data = terms.map((t, i) => {
    const amount =
      i === terms.length - 1
        ? D(total).minus(used)
        : D(total).times(t.pct).div(100).toDecimalPlaces(2);
    used = used.plus(amount);
    return {
      mouId: row.id,
      sequence: i + 1,
      name: t.name,
      percentage: D(t.pct),
      amount,
      timing: t.timing,
    };
  });
  await tx.paymentTerm.createMany({ data });
  return tx.paymentTerm.findMany({
    where: { mouId: row.id },
    orderBy: { sequence: "asc" },
  });
}

async function invoice(
  tx: Tx,
  term: { id: string; amount: Prisma.Decimal },
  projectId: string,
  customerId: string,
  invAgo: number,
  dueDays: number,
  pays: Pay[],
  fakturNo?: string,
) {
  const a = invoiceAmounts(term.amount, 12);
  const date = ago(invAgo);
  const inv = await tx.invoice.create({
    data: {
      invoiceNumber: await nextDocumentNumber(tx, "INV", date),
      paymentTermId: term.id,
      projectId,
      customerId,
      invoiceDate: date,
      dueDate: new Date(date.getTime() + dueDays * 86_400_000),
      subtotal: a.subtotal,
      ppnRate: 12,
      ppnAmount: a.ppnAmount,
      total: a.total,
    },
  });
  for (const p of pays) {
    await tx.payment.create({
      data: {
        invoiceId: inv.id,
        amount: a.total.times(p.frac).toDecimalPlaces(2),
        paidAt: ago(p.ago),
        method: "Transfer Bank",
        reference: "SAMPLE",
      },
    });
  }
  if (fakturNo)
    await tx.faktur.create({
      data: {
        fakturNumber: fakturNo,
        invoiceId: inv.id,
        fakturDate: date,
        dpp: a.subtotal,
        ppnAmount: a.ppnAmount,
      },
    });
}

async function expense(
  tx: Tx,
  e: {
    name: string;
    category: ExpenseCategory;
    projectId?: string;
    supplierId?: string;
    amount: number;
    ago: number;
    pays: Pay[];
  },
) {
  const row = await tx.expense.create({
    data: {
      name: `${TAG} ${e.name}`,
      category: e.category,
      projectId: e.projectId,
      supplierId: e.supplierId,
      amount: D(e.amount),
      transactionDate: ago(e.ago),
    },
  });
  for (const p of e.pays) {
    await tx.expensePayment.create({
      data: {
        expenseId: row.id,
        amount: D(e.amount).times(p.frac).toDecimalPlaces(2),
        paidAt: ago(p.ago),
        method: "Transfer Bank",
        reference: "SAMPLE",
      },
    });
  }
}

async function main() {
  if (process.env.NODE_ENV === "production")
    throw new Error("Data contoh tidak boleh dijalankan di production.");
  const existing = await prisma.customer.count({
    where: { companyName: { startsWith: TAG } },
  });
  if (existing > 0)
    throw new Error(
      "Data contoh sudah ada. Hapus dulu: npm run db:sample:clear -w server",
    );

  await prisma.$transaction(
    async (tx) => {
      const cust = (name: string, industry: string, pic: string) =>
        tx.customer.create({
          data: {
            companyName: `${TAG} ${name}`,
            industry,
            contactPerson: pic,
            phone: "0812-0000-0000",
            email: "sample@example.com",
            address: "Alamat contoh, Bekasi",
          },
        });
      const sup = (
        name: string,
        category: "CNC_MACHINES" | "SPARE_PARTS" | "MAINTENANCE_SERVICES",
      ) =>
        tx.supplier.create({
          data: {
            companyName: `${TAG} ${name}`,
            category,
            contactPerson: "Kontak Contoh",
            location: "Lokasi contoh",
          },
        });

      const c1 = await cust("PT Baja Presisi Nusantara", "Metal Fabrication", "Andi");
      const c2 = await cust("CV Mekatronika Sentosa", "Manufacturing", "Sari");
      const c3 = await cust("PT Otomotif Karya Mandiri", "Automotive", "Budi");
      const s1 = await sup("Taiwan CNC Trading", "CNC_MACHINES");
      const s2 = await sup("Spare Parts Asia", "SPARE_PARTS");
      await sup("Teknisi Servis Mandiri", "MAINTENANCE_SERVICES");

      // A: mesin CNC, selesai, semua termin lunas
      const a = await project(tx, "Pengadaan VMC 855", {
        customerId: c1.id,
        supplierId: s1.id,
        type: "MACHINE",
        status: "COMPLETED",
        price: 1_000_000_000,
        purchase: 780_000_000,
        extra: 25_000_000,
        created: 160,
      });
      const qa = await quotation(tx, a.id, 1, 1_000_000_000, 150, "ACCEPTED");
      const ta = await mou(tx, a.id, 1_000_000_000, 140, [
        { name: "Down Payment", pct: 30, timing: "Saat penandatanganan Perjanjian" },
        { name: "Sebelum pengiriman", pct: 40, timing: "Sebelum barang dikirim" },
        { name: "Pelunasan", pct: 30, timing: "Setelah instalasi & serah terima" },
      ], qa.id);
      await invoice(tx, ta[0], a.id, c1.id, 138, 14, [{ frac: 1, ago: 130 }], "SAMPLE-0001");
      await invoice(tx, ta[1], a.id, c1.id, 90, 14, [{ frac: 1, ago: 80 }], "SAMPLE-0002");
      await invoice(tx, ta[2], a.id, c1.id, 40, 14, [{ frac: 1, ago: 30 }], "SAMPLE-0003");
      await expense(tx, {
        name: "Pembelian mesin VMC 855",
        category: "MACHINE_PURCHASE",
        projectId: a.id,
        supplierId: s1.id,
        amount: 780_000_000,
        ago: 135,
        pays: [{ frac: 0.5, ago: 135 }, { frac: 0.5, ago: 100 }],
      });
      await expense(tx, {
        name: "Pengiriman & logistik VMC",
        category: "SHIPPING_LOGISTICS",
        projectId: a.id,
        amount: 25_000_000,
        ago: 70,
        pays: [{ frac: 1, ago: 70 }],
      });

      // B: suku cadang, berjalan; invoice termin 2 lewat jatuh tempo dan dibayar sebagian
      const b = await project(tx, "Suku cadang spindle", {
        customerId: c2.id,
        supplierId: s2.id,
        type: "SPARE_PART",
        status: "IN_PROGRESS",
        price: 150_000_000,
        purchase: 95_000_000,
        extra: 5_000_000,
        created: 70,
      });
      const qb = await quotation(tx, b.id, 1, 150_000_000, 65, "ACCEPTED");
      const tb = await mou(tx, b.id, 150_000_000, 60, [
        { name: "Down Payment", pct: 50, timing: "Saat penandatanganan Perjanjian" },
        { name: "Pelunasan", pct: 50, timing: "Setelah instalasi & serah terima" },
      ], qb.id);
      await invoice(tx, tb[0], b.id, c2.id, 58, 14, [{ frac: 1, ago: 50 }], "SAMPLE-0004");
      await invoice(tx, tb[1], b.id, c2.id, 20, 7, [{ frac: 0.3, ago: 10 }]);
      await expense(tx, {
        name: "Suku cadang spindle",
        category: "SPARE_PARTS",
        projectId: b.id,
        supplierId: s2.id,
        amount: 95_000_000,
        ago: 55,
        pays: [{ frac: 0.5, ago: 55 }],
      });

      // C: servis, negosiasi (dua versi penawaran, belum ada MOU)
      const c = await project(tx, "Overhaul mesin bubut", {
        customerId: c3.id,
        type: "SERVICE",
        status: "NEGOTIATION",
        price: 45_000_000,
        purchase: 20_000_000,
        extra: 3_000_000,
        created: 25,
      });
      await quotation(tx, c.id, 1, 50_000_000, 24, "SENT");
      await quotation(tx, c.id, 2, 45_000_000, 10, "SENT");

      // D: lead tanpa dokumen
      await project(tx, "Mesin CNC lathe", {
        customerId: c1.id,
        type: "MACHINE",
        status: "LEAD",
        price: 600_000_000,
        purchase: 0,
        extra: 0,
        created: 8,
      });

      // E: menang, MOU baru ditandatangani, belum ada invoice
      const e = await project(tx, "Mesin milling 5-axis", {
        customerId: c2.id,
        supplierId: s1.id,
        type: "MACHINE",
        status: "WON",
        price: 320_000_000,
        purchase: 250_000_000,
        extra: 10_000_000,
        created: 12,
      });
      await mou(tx, e.id, 320_000_000, 5, [
        { name: "Down Payment", pct: 30, timing: "Saat penandatanganan Perjanjian" },
        { name: "Pelunasan", pct: 70, timing: "Setelah instalasi & serah terima" },
      ]);

      // Pengeluaran operasional
      await expense(tx, {
        name: "Sewa kantor",
        category: "OPERATIONAL",
        amount: 5_000_000,
        ago: 20,
        pays: [{ frac: 1, ago: 20 }],
      });
      await expense(tx, {
        name: "Biaya transportasi",
        category: "TRANSPORTATION",
        amount: 1_200_000,
        ago: 3,
        pays: [],
      });
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
  console.log("Data contoh dibuat (semua berawalan [SAMPLE]).");
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());