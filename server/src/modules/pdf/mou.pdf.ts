import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { companyLogoPath, loadCompany } from "./company";
import { renderPdf } from "./helpers";
import { layoutMou } from "./mou.layout";

export async function buildMouPdf(id: string) {
  const mou = await prisma.mou.findUnique({
    where: { id },
    include: {
      terms: { orderBy: { sequence: "asc" } },
      project: { include: { customer: true } },
    },
  });
  if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");

  const co = await loadCompany();
  const buffer = await renderPdf(
    co,
    mou.number,
    (doc) => layoutMou(doc, { co, client: mou.project.customer, mou }),
    companyLogoPath(co),
  );
  return { buffer, filename: `${mou.number}.pdf` };
}