// Fungsi murni (tanpa database) agar mudah dites. Menerima string, number, atau Prisma.Decimal.
export type Moneyish = string | number | { toFixed(digits: number): string };
type Numish = string | number | { toNumber(): number };

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const fixed2 = (v: Moneyish) => {
  if (typeof v === "object") return v.toFixed(2);
  if (typeof v === "number") return v.toFixed(2);
  const [int = "0", frac = ""] = v.trim().split(".");
  return `${int || "0"}.${(frac + "00").slice(0, 2)}`;
};

export const rupiah = (v: Moneyish) => {
  const [int, frac] = fixed2(v).split(".");
  return `Rp ${int.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${frac === "00" ? "" : `,${frac}`}`;
};

// Tanggal disimpan sebagai tengah malam UTC dari tanggal yang dipilih, jadi dibaca dengan getter UTC.
export const dateParts = (d: Date) => ({
  day: DAYS[d.getUTCDay()],
  date: String(d.getUTCDate()),
  month: MONTHS[d.getUTCMonth()],
  year: String(d.getUTCFullYear()),
});

export const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (/^(pt|cv|ud)\.?$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

// Isian kosong dicetak sebagai titik-titik agar bisa ditulis tangan.
export const blank = (v: string | null | undefined, n = 24) => (v && v.trim() ? v.trim() : ".".repeat(n));

export const roman = (n: number) => ROMAN[n] ?? String(n);

export const pct = (p: Numish) => `${String(typeof p === "object" ? p.toNumber() : Number(p)).replace(".", ",")}%`;

// Nama termin lama kadang masih memuat persentase ("Pelunasan 70%"); persentase dicetak otomatis di kolom sendiri.
export const cleanTermName = (s: string) => s.replace(/\s*\d+([.,]\d+)?\s*%/g, "").replace(/\s{2,}/g, " ").trim() || s;