import { z } from "zod";
import { optionalEmail, optionalText, percent, requiredText } from "../../lib/zod";

export const settingsBody = z.object({
  companyName: requiredText("Nama perusahaan", 150),
  address: optionalText(500), // alamat di kop surat dan footer
  legalAddress: optionalText(500), // alamat di dokumen hukum (MOU)
  phone: optionalText(50),
  email: optionalEmail,
  signerName: optionalText(150),
  signerTitle: optionalText(100),
  dateFormat: z.enum(["DD/MM/YYYY", "DD MMM YYYY", "YYYY-MM-DD"]),
  defaultPpnRate: percent,
  defaultDueDays: z.coerce.number().int("Harus bilangan bulat").min(0, "Minimal 0").max(365, "Maksimal 365"),
    bankName: optionalText(100),
  bankAccountNumber: optionalText(50),
  bankAccountHolder: optionalText(150),
});

export type SettingsBody = z.infer<typeof settingsBody>;