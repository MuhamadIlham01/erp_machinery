import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { invoiceBalance } from "../finance/finance.calc";
import { companyLogoPath, loadCompany } from "./company";
import { renderPdf } from "./helpers";
import { layoutInvoice } from "./invoice.layout";

export async function buildInvoicePdf(id: string) {
  const inv = await prisma.invoice.findUnique({
    where: { id },
    include: {
      customer: true,
      project: { select: { code: true, name: true } },
      faktur: true,
      payments: { select: { amount: true } },
      paymentTerm: { include: { mou: { select: { number: true } } } },
    },
  });
  if (!inv) throw new AppError(404, "Invoice tidak ditemukan", "NOT_FOUND");
  if (inv.status === "VOID") throw new AppError(409, "Invoice yang di-void tidak dapat dicetak.", "CONFLICT");
  const co = await loadCompany();

  const { paid, outstanding } = invoiceBalance(inv.total, inv.payments.map((p) => p.amount));
  const buffer = await renderPdf(
    co,
    inv.invoiceNumber,
    (doc) =>
      layoutInvoice(doc, {
        co,
        client: inv.customer,
        project: inv.project,
        mouNumber: inv.paymentTerm.mou.number,
        term: inv.paymentTerm,
        invoice: inv,
        faktur: inv.faktur,
        paid,
        outstanding,
        hasPayments: inv.payments.length > 0,
      }),
    companyLogoPath(co),
  );
  return { buffer, filename: `${inv.invoiceNumber}.pdf` };
}