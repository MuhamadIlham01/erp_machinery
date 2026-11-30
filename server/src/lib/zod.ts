import { z } from "zod";

export const requiredText = (label: string, max = 255) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`);

export const optionalText = (max = 255) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .nullish()
    .transform((v) => v || null);

export const optionalEmail = z
  .string()
  .trim()
  .max(255)
  .nullish()
  .transform((v) => v || null)
  .refine(
    (v) => v === null || z.string().email().safeParse(v).success,
    "Email tidak valid",
  );

export const optionalUrl = z
  .string()
  .trim()
  .max(255)
  .nullish()
  .transform((v) => v || null)
  .refine(
    (v) => v === null || /^https?:\/\/.+/i.test(v),
    "Website harus diawali http:// atau https://",
  );

// Nominal diterima sebagai string/angka dan dikembalikan sebagai string (aman untuk Decimal)
export const money = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine(
    (v) => /^\d{1,16}(\.\d{1,2})?$/.test(v),
    "Nominal tidak valid (angka positif, maks. 2 desimal)",
  );

export const optionalDate = z
  .string()
  .nullish()
  .transform((v) => v || null)
  .refine(
    (v) => v === null || !Number.isNaN(Date.parse(v)),
    "Tanggal tidak valid",
  )
  .transform((v) => (v ? new Date(v) : null));

export const requiredDate = z
  .string()
  .min(1, "Tanggal wajib diisi")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Tanggal tidak valid")
  .transform((v) => new Date(v));

export const positiveMoney = money.refine(
  (v) => /[1-9]/.test(v),
  "Nominal harus lebih dari 0",
);

export const percent = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d{1,3}(\.\d{1,2})?$/.test(v) && Number(v) <= 100, "Persentase tidak valid (0–100)");   

export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid");

export const passwordField = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Password terlalu panjang (maks. 72 karakter)")
  .refine((v) => /[A-Za-z]/.test(v), "Password harus mengandung huruf")
  .refine((v) => /\d/.test(v), "Password harus mengandung angka");