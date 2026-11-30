import { SupplierCategory } from "@prisma/client";
import { z } from "zod";
import { baseListQuery } from "../../lib/pagination";
import {
  optionalEmail,
  optionalText,
  optionalUrl,
  requiredText,
} from "../../lib/zod";

export const supplierBody = z.object({
  companyName: requiredText("Nama perusahaan"),
  category: z.nativeEnum(SupplierCategory),
  contactPerson: optionalText(150),
  phone: optionalText(50),
  email: optionalEmail,
  location: optionalText(255),
  website: optionalUrl,
  notes: optionalText(2000),
});

export const supplierListQuery = baseListQuery.extend({
  sortBy: z.enum(["companyName", "createdAt", "category"]).default("createdAt"),
  category: z.nativeEnum(SupplierCategory).optional(),
});

export type SupplierBody = z.infer<typeof supplierBody>;
export type SupplierListQuery = z.infer<typeof supplierListQuery>;
