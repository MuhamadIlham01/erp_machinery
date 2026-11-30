import { Prisma } from "@prisma/client";

type Num = Prisma.Decimal | string | number;

// Estimated Profit = Selling Price - Purchase Cost - Estimated Additional Costs
export function estimatedProfit(selling: Num, purchase: Num, additional: Num) {
  return new Prisma.Decimal(selling).minus(purchase).minus(additional);
}

// Margin (%) = profit / revenue x 100. Mengembalikan null jika revenue 0.
export function marginPercent(
  profit: Prisma.Decimal,
  revenue: Num,
): Prisma.Decimal | null {
  const rev = new Prisma.Decimal(revenue);
  return rev.isZero() ? null : profit.div(rev).times(100).toDecimalPlaces(2);
}
