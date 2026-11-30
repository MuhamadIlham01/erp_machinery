import { ProjectStatus, TransactionType } from "@prisma/client";
import { z } from "zod";
import { baseListQuery } from "../../lib/pagination";
import { money, optionalDate, optionalText, requiredText } from "../../lib/zod";

export const projectBody = z.object({
  name: requiredText("Nama proyek", 200),
  customerId: z.string().min(1, "Customer wajib dipilih"),
  supplierId: z
    .string()
    .nullish()
    .transform((v) => v || null),
  transactionType: z.nativeEnum(TransactionType),
  description: optionalText(2000),
  sellingPrice: money,
  estimatedPurchaseCost: money.optional(), // hanya dipakai jika pengirim ADMIN
  estimatedAdditionalCosts: money.optional(), // hanya dipakai jika pengirim ADMIN
  expectedDeliveryDate: optionalDate,
  notes: optionalText(2000),
});

export const projectCreateBody = projectBody.extend({
  status: z.nativeEnum(ProjectStatus).optional(),
});

export const statusBody = z.object({
  status: z.nativeEnum(ProjectStatus),
  note: optionalText(500),
});

export const projectListQuery = baseListQuery.extend({
  sortBy: z
    .enum([
      "createdAt",
      "name",
      "code",
      "sellingPrice",
      "status",
      "expectedDeliveryDate",
    ])
    .default("createdAt"),
  status: z.nativeEnum(ProjectStatus).optional(),
  transactionType: z.nativeEnum(TransactionType).optional(),
  customerId: z.string().optional(),
  supplierId: z.string().optional(),
});

export type ProjectBody = z.infer<typeof projectBody>;
export type ProjectCreateBody = z.infer<typeof projectCreateBody>;
export type StatusBody = z.infer<typeof statusBody>;
export type ProjectListQuery = z.infer<typeof projectListQuery>;
