import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z
    .string()
    .min(32, "ganti-dengan-string-acak-minimal-32-karakter"),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
    UPLOAD_DIR: z.string().default("uploads"),
      COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});

export const env = schema.parse(process.env);
if (env.NODE_ENV === "production" && /ganti/i.test(env.JWT_SECRET)) {
  throw new Error("JWT_SECRET masih memakai nilai contoh. Ganti dengan string acak panjang di server/.env.");
}
