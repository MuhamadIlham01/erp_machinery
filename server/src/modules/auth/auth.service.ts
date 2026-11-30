import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { env } from "../../config/env";
import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";

type TokenUser = { id: string; name: string; email: string; role: Role; tokenVersion: number };

const sign = (u: TokenUser) => jwt.sign({ sub: u.id, role: u.role, tv: u.tokenVersion }, env.JWT_SECRET, { expiresIn: "8h" });
const publicUser = (u: TokenUser) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  const valid = user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) throw new AppError(401, "Email atau password salah", "INVALID_CREDENTIALS");
  return { token: sign(user), user: publicUser(user) };
}

// Mengganti password mematikan semua sesi lain; sesi ini mendapat token baru.
export async function changePassword(userId: string, current: string, next: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    throw new AppError(400, "Password saat ini salah", "INVALID_CREDENTIALS");
  }
  if (current === next) throw new AppError(400, "Password baru harus berbeda dari password saat ini", "VALIDATION_ERROR");
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(next, 12), tokenVersion: { increment: 1 } },
  });
  return { token: sign(updated), user: publicUser(updated) };
}