import { Role } from "@prisma/client";
import { estimatedProfit, marginPercent } from "./project.calc";
import { ProjectWithRels } from "./project.types";

// Titik tunggal pembatasan data: biaya pembelian, laba, dan margin hanya untuk ADMIN.
export function serializeProject(project: ProjectWithRels, role: Role) {
  const {
    estimatedPurchaseCost,
    estimatedAdditionalCosts,
    mou,
    quotations,
    ...visible
  } = project;

  // Nilai penjualan efektif: MOU (jika tidak dibatalkan) > penawaran terakhir > harga di data proyek
  const quotation = quotations[0] ?? null;
  const activeMou = mou && mou.status !== "CANCELLED" ? mou : null;
  const price = activeMou
    ? { source: "MOU" as const, value: activeMou.totalValue }
    : quotation
      ? { source: "QUOTATION" as const, value: quotation.amount }
      : { source: "PROJECT" as const, value: project.sellingPrice };

  const base = {
    ...visible,
    priceSource: price.source,
    effectivePrice: price.value.toFixed(2),
    mou: activeMou
      ? { number: activeMou.number, status: activeMou.status }
      : null,
  };
  if (role !== "ADMIN") return base;

  const profit = estimatedProfit(
    price.value,
    estimatedPurchaseCost,
    estimatedAdditionalCosts,
  );
  const margin = marginPercent(profit, price.value);
  return {
    ...base,
    estimatedPurchaseCost,
    estimatedAdditionalCosts,
    estimatedProfit: profit.toFixed(2),
    estimatedMarginPercent: margin ? margin.toFixed(2) : null,
  };
}
