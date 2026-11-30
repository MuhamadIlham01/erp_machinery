# ERP Machinery Sourcing

ERP internal sederhana untuk bisnis sourcing mesin CNC dan suku cadang: customer, supplier, proyek/deal, penawaran, MoU, invoice, faktur pajak, pembayaran, pengeluaran, dan dashboard.

Stack: React + TypeScript + Vite + Tailwind (client), Node.js + Express + TypeScript (server), PostgreSQL + Prisma.

## Prasyarat

- Node.js 20 atau lebih baru
- PostgreSQL 15 atau lebih baru (dikembangkan dengan 18)

## Instalasi

```bash
npm install
cp server/.env.example server/.env      # lalu isi DATABASE_URL, JWT_SECRET, dan SEED_ADMIN_*
psql -U postgres -c "CREATE DATABASE erp_machinery;"
npm run db:migrate -- --name init       # pada instalasi baru: menerapkan semua migrasi
npm run db:seed                         # membuat admin pertama dan pengaturan awal
```

Salin logo perusahaan ke `server/assets/logo.png` (cadangan untuk PDF jika belum ada logo di Settings).

## Menjalankan

```bash
npm run dev
```

- Aplikasi: http://localhost:5173
- API: http://localhost:4000/api/v1 (cek: `/api/v1/health`)
- Login dengan akun dari `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## Perintah berguna

| Perintah | Fungsi |
|---|---|
| `npm run test -w server` | Menjalankan tes perhitungan keuangan, format PDF, dan aturan user |
| `npm run db:studio -w server` | Melihat isi database |
| `npm run db:company -w server` | Mengisi data perusahaan awal (menimpa Settings, jalankan hanya pada instalasi baru) |
| `npm run db:sample` | Mengisi **data contoh** berawalan `[SAMPLE]` (development saja) |
| `npm run db:sample:clear` | Menghapus data contoh |
| `npm run user:create -w server -- "Nama" email password [ADMIN\|USER]` | Membuat user lewat terminal |

## Peran

- **Admin**: semua fitur, termasuk biaya pembelian, laba, margin, pengeluaran, Settings, dan kelola user.
- **User**: operasional harian (customer, supplier, proyek, dokumen, invoice, pembayaran). Biaya, laba, dan pengeluaran tidak dikirim oleh server.

## Aturan keuangan

- Pendapatan = total invoice aktif (termasuk PPN, default 12%). Invoice yang belum dibayar tidak dihitung sebagai kas.
- Kas diterima = jumlah pembayaran yang tercatat.
- Biaya diakui saat pengeluaran dicatat; kas keluar dihitung dari pembayaran ke supplier.
- Laba aktual = pendapatan − biaya proyek tercatat. Laba estimasi memakai nilai MoU, lalu penawaran terakhir, lalu harga di data proyek.
- Semua perhitungan ada di server (`server/src/modules/finance/finance.calc.ts`), dengan tes.
- Invoice tidak dihapus, hanya di-void (Admin). Data yang dipakai transaksi keuangan tidak bisa dihapus.

## Struktur

```
client/                 React app (src/features/<modul>, src/components/ui)
server/
  prisma/               schema, migrasi, seed
  src/modules/<modul>/  routes -> controller -> service (+ schema Zod)
  src/lib/              helper (uang, nomor dokumen, upload, kunci baris)
  uploads/              file yang diunggah (lampiran MoU, logo) - JANGAN di-commit
```

## Backup

Dua hal harus dibackup bersama: database PostgreSQL dan folder `server/uploads`.

```bash
pg_dump -U postgres erp_machinery > backup-$(date +%F).sql
```

## Catatan keamanan

- Ganti `JWT_SECRET` dengan string acak panjang dan password admin awal setelah login pertama.
- Jangan jalankan `db:sample` di production (otomatis ditolak jika `NODE_ENV=production`).
- Aplikasi ini ditujukan untuk jaringan lokal/internal. Jika dibuka ke internet, pasang HTTPS dan reverse proxy.
