import path from "path";
import { uploadDir } from "../../lib/upload";
import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";

export const companyLogoPath = (co: { logoFile: string | null }) =>
  co.logoFile ? path.join(uploadDir, co.logoFile) : null;

export async function loadCompany() {
  const c = await prisma.companySettings.findUnique({ where: { id: 1 } });
  if (!c || !c.address) {
    throw new AppError(
      400,
      "Data perusahaan belum lengkap. Jalankan: npm run db:company -w server",
      "SETTINGS_MISSING",
    );
  }
  return c;
}