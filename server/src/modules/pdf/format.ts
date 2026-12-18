// Fungsi murni (tanpa database) agar mudah dites. Menerima string, number, atau Prisma.Decimal.
export type Moneyish = string | number | { toFixed(digits: number): string };
export type Numish = string | number | { toNumber(): number };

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

export const longDate = (d: Date) => {
  const p = dateParts(d);
  return `${p.date} ${p.month} ${p.year}`;
};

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

// ---- Terbilang ----
const UNITS = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
const SCALES: [bigint, string][] = [
  [10n ** 12n, "triliun"],
  [10n ** 9n, "miliar"],
  [10n ** 6n, "juta"],
];

function say(n: bigint): string {
  if (n < 12n) return UNITS[Number(n)];
  if (n < 20n) return `${say(n - 10n)} belas`;
  if (n < 100n) return `${say(n / 10n)} puluh${n % 10n ? ` ${say(n % 10n)}` : ""}`;
  if (n < 200n) return `seratus${n % 100n ? ` ${say(n % 100n)}` : ""}`;
  if (n < 1000n) return `${say(n / 100n)} ratus${n % 100n ? ` ${say(n % 100n)}` : ""}`;
  if (n < 2000n) return `seribu${n % 1000n ? ` ${say(n % 1000n)}` : ""}`;
  if (n < 10n ** 6n) return `${say(n / 1000n)} ribu${n % 1000n ? ` ${say(n % 1000n)}` : ""}`;
  for (const [unit, name] of SCALES) {
    if (n >= unit) return `${say(n / unit)} ${name}${n % unit ? ` ${say(n % unit)}` : ""}`;
  }
  return n.toString();
}

export function terbilangRupiah(v: Moneyish) {
  const [int, frac] = fixed2(v).split(".");
  let words = say(BigInt(int));
  if (frac !== "00") words += ` koma ${frac.startsWith("0") ? "nol " : ""}${say(BigInt(frac))}`;
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} rupiah`;
}