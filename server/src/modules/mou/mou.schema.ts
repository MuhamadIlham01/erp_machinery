import { MouStatus } from "@prisma/client";
import { z } from "zod";
import { optionalDate, optionalText, positiveMoney, requiredText } from "../../lib/zod";
import { baseListQuery } from "../../lib/pagination";

export const mouBody = z.object({
  quotationId: z.string().nullish().transform((v) => v || null),
  totalValue: positiveMoney,
  notes: optionalText(2000),
  subject: requiredText("Judul pengadaan", 100),
  signingPlace: optionalText(100),
  clientSignerName: optionalText(150),
  clientSignerTitle: optionalText(100),
  itemType: optionalText(200),
  itemQty: optionalText(100),
  deliveryEstimate: optionalText(200),
  installationAddress: optionalText(500),
  warrantyPeriod: optionalText(100),
  disputeForum: optionalText(200),
  validityDays: z
    .union([z.string(), z.number()])
    .nullish()
    .transform((v) => (v === null || v === undefined || v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v > 0 && v <= 3650), "Masa berlaku tidak valid (1–3650 hari)"),
  specs: z
    .array(z.object({ item: requiredText("Nama item spesifikasi", 100), value: optionalText(300) }))
    .max(30, "Maksimal 30 baris spesifikasi")
    .default([]),
});

export const termsBody = z.object({
  terms: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Nama termin wajib diisi").max(100, "Nama termin maksimal 100 karakter"),
        amount: positiveMoney,
        plannedDueDate: optionalDate,
        timing: optionalText(150),
      }),
    )
    .max(12, "Maksimal 12 termin"),
});

export const mouStatusBody = z.object({
  status: z.nativeEnum(MouStatus),
  signedDate: optionalDate,
});

export type MouBody = z.infer<typeof mouBody>;
export type TermsBody = z.infer<typeof termsBody>;
export type MouStatusBody = z.infer<typeof mouStatusBody>;

export const registryBody = z.object({
  docNumber: optionalText(100),
  driveUrl: optionalText(500).refine(
    (v) => v === null || /^https:\/\/(drive|docs)\.google\.com\/\S+$/i.test(v),
    "Link harus berupa tautan Google Drive/Docs (https://drive.google.com/… atau https://docs.google.com/…)",
  ),
});

export const mouListQuery = baseListQuery.extend({ status: z.nativeEnum(MouStatus).optional() });

export type RegistryBody = z.infer<typeof registryBody>;
export type MouListQuery = z.infer<typeof mouListQuery>;