import fs from "fs";
import path from "path";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../lib/errors";
import { EXPECTED_MIME, detectMime, uploadDir } from "../../lib/upload";
import { SettingsBody } from "./settings.schema";

export const get = () =>
  prisma.companySettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, companyName: "Nama Perusahaan Anda" } });

// Bagian yang aman dilihat semua pengguna yang login.
export async function publicView() {
  const s = await get();
  return {
    companyName: s.companyName,
    currency: s.currency,
    dateFormat: s.dateFormat,
    defaultPpnRate: String(Number(s.defaultPpnRate)),
    defaultDueDays: s.defaultDueDays,
    hasLogo: !!s.logoFile,
    updatedAt: s.updatedAt,
  };
}

export async function update(input: SettingsBody) {
  const data = { ...input, currency: "IDR" };
  return prisma.companySettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
}

export async function logoPath() {
  const s = await get();
  return s.logoFile ? path.join(uploadDir, s.logoFile) : null;
}

export async function setLogo(file: Express.Multer.File) {
  try {
    const mime = await detectMime(file.path);
    const ext = path.extname(file.filename).toLowerCase();
    if (!mime || mime === "application/pdf" || mime !== EXPECTED_MIME[ext]) {
      throw new AppError(400, "Logo harus berupa file PNG atau JPG yang valid.", "INVALID_FILE");
    }
    const old = (await get()).logoFile;
    await prisma.companySettings.update({ where: { id: 1 }, data: { logoFile: file.filename } });
    if (old) await fs.promises.unlink(path.join(uploadDir, old)).catch(() => {});
  } catch (e) {
    await fs.promises.unlink(file.path).catch(() => {});
    throw e;
  }
}

export async function removeLogo() {
  const old = (await get()).logoFile;
  await prisma.companySettings.update({ where: { id: 1 }, data: { logoFile: null } });
  if (old) await fs.promises.unlink(path.join(uploadDir, old)).catch(() => {});
}