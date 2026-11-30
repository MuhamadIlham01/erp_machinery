import type { DateFormat } from "../types/models";

const MON = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
let dateFormat: DateFormat = "DD/MM/YYYY";

// Dipanggil sekali oleh AppSettingsProvider setelah pengaturan dimuat.
export const setDateFormat = (f: DateFormat) => {
  dateFormat = f;
};

const dateParts = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatDate(v?: string | null) {
  if (!v) return "—";
  const parts = dateParts.formatToParts(new Date(v));
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const [dd, mm, yyyy] = [get("day"), get("month"), get("year")];
  if (dateFormat === "YYYY-MM-DD") return `${yyyy}-${mm}-${dd}`;
  if (dateFormat === "DD MMM YYYY") return `${dd} ${MON[Number(mm) - 1]} ${yyyy}`;
  return `${dd}/${mm}/${yyyy}`;
}

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export const formatIDR = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === "" ? "—" : idr.format(Number(v));

export const toDateInput = (v?: string | null) => (v ? v.slice(0, 10) : "");

// "1000000.00" -> "1000000" untuk isian form
export const plainNumber = (v?: string | null) =>
  v ? v.replace(/\.00$/, "") : "";

// Tanggal hari ini (WIB) untuk isian <input type="date">
export const todayInput = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

export const addDaysInput = (d: string, n: number) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};