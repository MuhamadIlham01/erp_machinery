export function toCents(v: string): bigint {
  const [int = "0", frac = ""] = v.trim().split(".");
  return BigInt(int || "0") * 100n + BigInt((frac + "00").slice(0, 2));
}

export function fromCents(c: bigint): string {
  const int = c / 100n;
  const frac = c % 100n;
  return frac === 0n
    ? int.toString()
    : `${int}.${frac.toString().padStart(2, "0")}`;
}

// Membagi total menurut persentase. Baris terakhir menyerap sisa pembulatan.
export function splitByPercent(total: string, percents: number[]): string[] {
  const totalCents = toCents(total);
  let used = 0n;
  return percents.map((p, i) => {
    const part =
      i === percents.length - 1
        ? totalCents - used
        : (totalCents * BigInt(p)) / 100n;
    used += part;
    return fromCents(part);
  });
}
// PPN dalam sen, pembulatan setengah ke atas. Sama dengan perhitungan server.
export function calcPpn(subtotal: string, rate: string) {
  const sub = toCents(subtotal || "0");
  const ppn = (sub * toCents(rate || "0") + 5000n) / 10000n;
  return { ppn: fromCents(ppn), total: fromCents(sub + ppn) };
}
