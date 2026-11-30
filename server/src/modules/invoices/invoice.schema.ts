import { z } from "zod";
import {
  optionalText,
  percent,
  positiveMoney,
  requiredDate,
  requiredText,
} from "../../lib/zod";

export const invoiceCreateBody = z
  .object({
    paymentTermId: z.string().min(1, "Termin wajib dipilih"),
    invoiceDate: requiredDate,
    dueDate: requiredDate,
    ppnRate: percent.default("12"),
    notes: optionalText(2000),
  })
  .refine((d) => d.dueDate >= d.invoiceDate, {
    message: "Jatuh tempo tidak boleh sebelum tanggal invoice",
    path: ["dueDate"],
  });

export const invoiceUpdateBody = z.object({
  dueDate: requiredDate,
  notes: optionalText(2000),
});
export const voidBody = z.object({ reason: requiredText("Alasan void", 500) });

export const paymentBody = z.object({
  amount: positiveMoney,
  paidAt: requiredDate,
  method: optionalText(50),
  reference: optionalText(100),
  notes: optionalText(1000),
});

export const fakturBody = z.object({
  fakturNumber: requiredText("Nomor faktur pajak", 50),
  fakturDate: requiredDate,
  notes: optionalText(1000),
});

export type InvoiceCreateBody = z.infer<typeof invoiceCreateBody>;
export type InvoiceUpdateBody = z.infer<typeof invoiceUpdateBody>;
export type PaymentBody = z.infer<typeof paymentBody>;
export type FakturBody = z.infer<typeof fakturBody>;
