import { QuotationStatus } from "@prisma/client";
import { z } from "zod";
import {
  optionalDate,
  optionalText,
  positiveMoney,
  requiredDate,
} from "../../lib/zod";

export const quotationBody = z
  .object({
    quotationDate: requiredDate,
    validUntil: optionalDate,
    amount: positiveMoney,
    notes: optionalText(2000),
  })
  .refine((d) => !d.validUntil || d.validUntil >= d.quotationDate, {
    message: "Tanggal berlaku tidak boleh sebelum tanggal penawaran",
    path: ["validUntil"],
  });

export const quotationStatusBody = z.object({
  status: z.nativeEnum(QuotationStatus),
});

export type QuotationBody = z.infer<typeof quotationBody>;
