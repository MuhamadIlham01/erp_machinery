import { describe, expect, it } from "vitest";
import { blank, cleanTermName, dateParts, pct, roman, rupiah, titleCase } from "./format";
import { longDate, terbilangRupiah } from "./format";

describe("pdf format", () => {
  it("rupiah", () => {
    expect(rupiah("100000000")).toBe("Rp 100.000.000");
    expect(rupiah("1234.5")).toBe("Rp 1.234,50");
    expect(rupiah(0)).toBe("Rp 0");
  });
  it("tanggal Indonesia", () => {
    expect(dateParts(new Date("2026-10-14"))).toEqual({ day: "Rabu", date: "14", month: "Oktober", year: "2026" });
  });
  it("titleCase nama PT", () => {
    expect(titleCase("PT. INTEGRA MESIN GLOBAL")).toBe("PT. Integra Mesin Global");
  });
  it("blank, roman, pct", () => {
    expect(blank(null, 5)).toBe(".....");
    expect(blank("  Bekasi ")).toBe("Bekasi");
    expect(roman(3)).toBe("III");
    expect(pct("30.00")).toBe("30%");
    expect(pct("33.33")).toBe("33,33%");
  });
  it("membuang persentase lama dari nama termin", () => {
    expect(cleanTermName("Pelunasan 70%")).toBe("Pelunasan");
    expect(cleanTermName("DP 30%")).toBe("DP");
    expect(cleanTermName("Termin 2")).toBe("Termin 2");
  });
    it("tanggal panjang", () => {
    expect(longDate(new Date("2026-10-14"))).toBe("14 Oktober 2026");
  });
  it("terbilang rupiah", () => {
    expect(terbilangRupiah(112000000)).toBe("Seratus dua belas juta rupiah");
    expect(terbilangRupiah(0)).toBe("Nol rupiah");
    expect(terbilangRupiah(1000)).toBe("Seribu rupiah");
    expect(terbilangRupiah(2500000)).toBe("Dua juta lima ratus ribu rupiah");
    expect(terbilangRupiah(1000001)).toBe("Satu juta satu rupiah");
    expect(terbilangRupiah(111)).toBe("Seratus sebelas rupiah");
    expect(terbilangRupiah(1250000000)).toBe("Satu miliar dua ratus lima puluh juta rupiah");
    expect(terbilangRupiah("1234.50")).toBe("Seribu dua ratus tiga puluh empat koma lima puluh rupiah");
    expect(terbilangRupiah("0.05")).toBe("Nol koma nol lima rupiah");
  });
});