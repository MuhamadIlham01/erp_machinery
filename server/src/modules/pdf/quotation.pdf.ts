import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { invoiceAmounts } from "../finance/finance.calc";
import { companyLogoPath, loadCompany } from "./company";
import { renderPdf } from "./helpers";
import { layoutQuotation } from "./quotation.layout";

export async function buildQuotationPdf(id: string) {
  const q = await prisma.quotation.findUnique({
    where: { id },
    include: { project: { include: { customer: true } } },
  });
  if (!q) throw new AppError(404, "Penawaran tidak ditemukan", "NOT_FOUND");
  const co = await loadCompany();

  // PPN pada penawaran adalah gambaran dengan tarif default; nilai final ditentukan saat invoice terbit.
  const amounts = invoiceAmounts(q.amount, co.defaultPpnRate);
  const buffer = await renderPdf(
    co,
    q.number,
    (doc) =>
      layoutQuotation(doc, {
        co,
        client: q.project.customer,
        project: q.project,
        quotation: q,
        ppnRate: co.defaultPpnRate,
        ppnAmount: amounts.ppnAmount,
        total: amounts.total,
      }),
    companyLogoPath(co),
  );
  return { buffer, filename: `${q.number}.pdf` };
}