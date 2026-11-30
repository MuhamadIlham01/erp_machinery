import { z } from "zod";
import { baseListQuery } from "../../lib/pagination";
import { optionalEmail, optionalText, requiredText } from "../../lib/zod";

export const customerBody = z.object({
  companyName: requiredText("Nama perusahaan"),
  industry: optionalText(100),
  contactPerson: requiredText("Contact person", 150),
  phone: optionalText(50),
  email: optionalEmail,
  address: optionalText(500),
  taxId: optionalText(50),
  notes: optionalText(2000),
});

export const customerListQuery = baseListQuery.extend({
  sortBy: z.enum(["companyName", "createdAt", "industry"]).default("createdAt"),
  industry: z.string().trim().optional(),
});

export type CustomerBody = z.infer<typeof customerBody>;
export type CustomerListQuery = z.infer<typeof customerListQuery>;
