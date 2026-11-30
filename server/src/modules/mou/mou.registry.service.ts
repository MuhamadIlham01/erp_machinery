import fs from "fs";
import path from "path";
import { Request } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../../lib/errors";
import { skipTake } from "../../lib/pagination";
import { prisma } from "../../lib/prisma";
import { EXPECTED_MIME, detectMime, uploadDir } from "../../lib/upload";
import { MouListQuery, RegistryBody } from "./mou.schema";
import { getFull } from "./mou.service";

type AuthUser = NonNullable<Request["user"]>;

export const filePath = (storedName: string) => path.join(uploadDir, storedName);

export async function list(q: MouListQuery) {
  const ci = (v: string) => ({ contains: v, mode: "insensitive" as const });
  const where: Prisma.MouWhereInput = {
    ...(q.status ? { status: q.status } : {}),
    ...(q.search
      ? {
          OR: [
            { number: ci(q.search) },
            { docNumber: ci(q.search) },
            { project: { name: ci(q.search) } },
            { project: { code: ci(q.search) } },
            { project: { customer: { companyName: ci(q.search) } } },
          ],
        }
      : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.mou.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...skipTake(q),
      include: {
        project: { select: { id: true, code: true, name: true, customer: { select: { id: true, companyName: true } } } },
        _count: { select: { attachments: true } },
      },
    }),
    prisma.mou.count({ where }),
  ]);
  return { items, total };
}

export async function updateRegistry(id: string, input: RegistryBody) {
  const mou = await prisma.mou.findUnique({ where: { id }, select: { id: true } });
  if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");
  await prisma.mou.update({ where: { id }, data: { docNumber: input.docNumber, driveUrl: input.driveUrl } });
  return getFull(id);
}

export async function addAttachment(mouId: string, file: Express.Multer.File, user: AuthUser) {
  try {
    const mou = await prisma.mou.findUnique({
      where: { id: mouId },
      select: { number: true, projectId: true, _count: { select: { attachments: true } } },
    });
    if (!mou) throw new AppError(404, "MOU tidak ditemukan", "NOT_FOUND");
    if (mou._count.attachments >= 20) throw new AppError(409, "Maksimal 20 file per MOU.", "CONFLICT");

    const mime = await detectMime(file.path);
    const ext = path.extname(file.filename).toLowerCase();
    if (!mime || mime !== EXPECTED_MIME[ext]) {
      throw new AppError(400, "Isi file tidak sesuai dengan ekstensinya (hanya PDF, JPG, PNG asli).", "INVALID_FILE");
    }

    // multer membaca nama file sebagai latin1; ubah kembali ke UTF-8
    const original = Buffer.from(file.originalname, "latin1").toString("utf8");
    const fileName = path.basename(original).replace(/[\u0000-\u001f\\/]/g, "_").slice(0, 200) || file.filename;

    const created = await prisma.mouAttachment.create({
      data: { mouId, fileName, storedName: file.filename, mimeType: mime, size: file.size, uploadedBy: user.name },
    });
    await prisma.projectHistory.create({
      data: { projectId: mou.projectId, userId: user.id, field: "mouFile", newValue: fileName, note: `${mou.number}: lampiran ditambahkan` },
    });
    return created;
  } catch (e) {
    await fs.promises.unlink(file.path).catch(() => {});
    throw e;
  }
}

export async function getAttachment(id: string) {
  const a = await prisma.mouAttachment.findUnique({ where: { id } });
  if (!a) throw new AppError(404, "File tidak ditemukan", "NOT_FOUND");
  return a;
}

export async function removeAttachment(id: string, user: AuthUser) {
  const a = await prisma.mouAttachment.findUnique({ where: { id }, include: { mou: { select: { number: true, projectId: true } } } });
  if (!a) throw new AppError(404, "File tidak ditemukan", "NOT_FOUND");
  await prisma.$transaction([
    prisma.mouAttachment.delete({ where: { id } }),
    prisma.projectHistory.create({
      data: { projectId: a.mou.projectId, userId: user.id, field: "mouFile", oldValue: a.fileName, note: `${a.mou.number}: lampiran dihapus` },
    }),
  ]);
  await fs.promises.unlink(filePath(a.storedName)).catch(() => {});
}