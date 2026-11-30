import bcrypt from "bcryptjs";
import type { Request } from "express";
import type { Prisma } from "@prisma/client";
import { AppError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import { userChangeProblem } from "./user.rules";
import type { UserCreateBody, UserUpdateBody } from "./user.schema";

type AuthUser = NonNullable<Request["user"]>;

const select = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true } satisfies Prisma.UserSelect;

export const list = (search?: string) =>
  prisma.user.findMany({
    where: search
      ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { email: { contains: search, mode: "insensitive" } }] }
      : {},
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select,
  });

async function assertEmailFree(tx: Prisma.TransactionClient, email: string, exceptId?: string) {
  const found = await tx.user.findUnique({ where: { email }, select: { id: true } });
  if (found && found.id !== exceptId) throw new AppError(409, "Email sudah dipakai pengguna lain.", "DUPLICATE");
}

export async function create(input: UserCreateBody) {
  await assertEmailFree(prisma, input.email);
  return prisma.user.create({
    data: { name: input.name, email: input.email, role: input.role, passwordHash: await bcrypt.hash(input.password, 12) },
    select,
  });
}

export async function update(id: string, input: UserUpdateBody, actor: AuthUser) {
  return prisma.$transaction(async (tx) => {
    // Kunci semua baris admin agar dua perubahan bersamaan tidak bisa sama-sama lolos aturan "admin terakhir".
    await tx.$queryRaw`SELECT id FROM "User" WHERE role = 'ADMIN' FOR UPDATE`;
    const target = await tx.user.findUnique({ where: { id } });
    if (!target) throw new AppError(404, "User tidak ditemukan", "NOT_FOUND");
    if (input.email !== target.email) await assertEmailFree(tx, input.email, id);

    const otherActiveAdmins = await tx.user.count({ where: { role: "ADMIN", isActive: true, id: { not: id } } });
    const problem = userChangeProblem({
      target,
      next: { role: input.role, isActive: input.isActive },
      isSelf: actor.id === id,
      otherActiveAdmins,
    });
    if (problem) throw new AppError(409, problem, "CONFLICT");

    const deactivated = target.isActive && !input.isActive;
    return tx.user.update({
      where: { id },
      data: { name: input.name, email: input.email, role: input.role, isActive: input.isActive, ...(deactivated ? { tokenVersion: { increment: 1 } } : {}) },
      select,
    });
  });
}

export async function resetPassword(id: string, newPassword: string, actor: AuthUser) {
  if (id === actor.id) {
    throw new AppError(400, "Gunakan menu Ganti Password untuk akun Anda sendiri.", "VALIDATION_ERROR");
  }
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!target) throw new AppError(404, "User tidak ditemukan", "NOT_FOUND");
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(newPassword, 12), tokenVersion: { increment: 1 } },
  });
}