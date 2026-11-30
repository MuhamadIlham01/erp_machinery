import { Role } from "@prisma/client";
import { z } from "zod";
import { passwordField, requiredText } from "../../lib/zod";

const email = z.string().trim().toLowerCase().email("Email tidak valid");

export const userCreateBody = z.object({
  name: requiredText("Nama", 100),
  email,
  password: passwordField,
  role: z.nativeEnum(Role),
});

export const userUpdateBody = z.object({
  name: requiredText("Nama", 100),
  email,
  role: z.nativeEnum(Role),
  isActive: z.boolean(),
});

export const resetPasswordBody = z.object({ newPassword: passwordField });

export type UserCreateBody = z.infer<typeof userCreateBody>;
export type UserUpdateBody = z.infer<typeof userUpdateBody>;