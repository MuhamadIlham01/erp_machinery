import { describe, expect, it } from "vitest";
import { blank, cleanTermName, dateParts, pct, roman, rupiah, titleCase } from "./format";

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
});