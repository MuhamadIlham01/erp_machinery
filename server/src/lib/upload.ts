import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import { env } from "../config/env";
import { AppError } from "./errors";

export const uploadDir = path.resolve(env.UPLOAD_DIR);
fs.mkdirSync(uploadDir, { recursive: true });

export const EXPECTED_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

export const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    path.extname(file.originalname).toLowerCase() in EXPECTED_MIME
      ? cb(null, true)
      : cb(new AppError(400, "Hanya file PDF, JPG, atau PNG yang diperbolehkan", "INVALID_FILE")),
});

// Memastikan isi file benar-benar PDF/JPG/PNG, bukan hanya ekstensinya.
export async function detectMime(filePath: string): Promise<string | null> {
  const fh = await fs.promises.open(filePath, "r");
  try {
    const buf = Buffer.alloc(8);
    await fh.read(buf, 0, 8, 0);
    if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
    if (buf[0] === 0x89 && buf.subarray(1, 4).toString("latin1") === "PNG") return "image/png";
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
    return null;
  } finally {
    await fh.close();
  }
}

// Khusus logo: hanya PNG/JPG, maks. 2 MB.
export const logoUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `logo-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    [".png", ".jpg", ".jpeg"].includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new AppError(400, "Logo harus berupa file PNG atau JPG", "INVALID_FILE")),
});