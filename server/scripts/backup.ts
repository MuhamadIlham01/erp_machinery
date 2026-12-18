import "dotenv/config";
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

function main() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL belum diisi di server/.env");

  const url = new URL(raw);
  url.searchParams.delete("schema"); // parameter khusus Prisma, tidak dikenal pg_dump
  const password = decodeURIComponent(url.password);
  url.password = ""; // kata sandi dikirim lewat PGPASSWORD, bukan di baris perintah

  const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" }).replace(/[: ]/g, "-");
  const dir = path.resolve(process.env.BACKUP_DIR ?? "backups", stamp);
  fs.mkdirSync(dir, { recursive: true });

  const dump = path.join(dir, "database.dump");
  const r = spawnSync("pg_dump", ["--dbname", url.toString(), "--format=custom", "--file", dump], {
    stdio: "inherit",
    env: { ...process.env, PGPASSWORD: password },
  });
  if (r.error) throw new Error("pg_dump tidak ditemukan. Pastikan folder bin PostgreSQL ada di PATH.");
  if (r.status !== 0) throw new Error("pg_dump gagal (lihat pesan di atas).");

  const uploads = path.resolve(process.env.UPLOAD_DIR ?? "uploads");
  if (fs.existsSync(uploads)) fs.cpSync(uploads, path.join(dir, "uploads"), { recursive: true });

  console.log(`Backup selesai: ${dir}`);
  console.log("Salin folder ini ke disk lain atau cloud. Backup di disk yang sama tidak melindungi dari kerusakan disk.");
}

try {
  main();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}