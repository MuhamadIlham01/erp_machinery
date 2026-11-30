import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const [name, email, password, role = "USER"] = process.argv.slice(2);

async function main() {
  if (!name || !email || !password || !["ADMIN", "USER"].includes(role)) {
    console.error(
      'Pemakaian: npm run user:create -w server -- "Nama" email password [ADMIN|USER]',
    );
    process.exit(1);
  }
  await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash: await bcrypt.hash(password, 12),
      role: role as "ADMIN" | "USER",
    },
  });
  console.log(`User ${email} (${role}) dibuat.`);
}

main().finally(() => prisma.$disconnect());
