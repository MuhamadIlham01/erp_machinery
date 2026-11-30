  import { describe, expect, it } from "vitest";
  import {
    invoiceAmounts,
    invoiceBalance,
    isOverdue,
    paymentStatus,
    projectFinancials,
    actualProfit,
  } from "./finance.calc";

  describe("invoiceAmounts", () => {
    it("menghitung PPN 12%", () => {
      const r = invoiceAmounts("100000000", 12);
      expect(r.ppnAmount.toFixed(2)).toBe("12000000.00");
      expect(r.total.toFixed(2)).toBe("112000000.00");
    });
    it("membulatkan setengah ke atas", () => {
      expect(invoiceAmounts("33333.33", 12).ppnAmount.toFixed(2)).toBe("4000.00"); // 3999.9996
      expect(invoiceAmounts("0.05", 10).ppnAmount.toFixed(2)).toBe("0.01"); // 0.005
    });
    it("mendukung tarif lain dan 0%", () => {
      expect(invoiceAmounts("1000000", 11).total.toFixed(2)).toBe("1110000.00");
      expect(invoiceAmounts("1000000", 0).total.toFixed(2)).toBe("1000000.00");
    });
  });

  describe("paymentStatus & invoiceBalance", () => {
    it("menentukan status", () => {
      expect(paymentStatus(100, 0)).toBe("UNPAID");
      expect(paymentStatus(100, 40)).toBe("PARTIALLY_PAID");
      expect(paymentStatus(100, 100)).toBe("PAID");
    });
    it("menjumlahkan pembayaran parsial tanpa galat desimal", () => {
      const b = invoiceBalance("0.3", ["0.1", "0.2"]);
      expect(b.status).toBe("PAID");
      expect(b.outstanding.toFixed(2)).toBe("0.00");
    });
    it("menghitung sisa tagihan", () => {
      const b = invoiceBalance("112000000", ["33600000"]);
      expect(b.outstanding.toFixed(2)).toBe("78400000.00");
      expect(b.status).toBe("PARTIALLY_PAID");
    });
  });

  describe("isOverdue", () => {
    const now = new Date("2026-10-13T05:00:00Z");
    it("terlambat jika lewat jatuh tempo dan masih ada sisa", () => {
      expect(isOverdue(new Date("2026-10-12"), 1, false, now)).toBe(true);
    });
    it("hari jatuh tempo belum terlambat", () => {
      expect(isOverdue(new Date("2026-10-13"), 1, false, now)).toBe(false);
    });
    it("tidak terlambat jika lunas atau void", () => {
      expect(isOverdue(new Date("2026-10-01"), 0, false, now)).toBe(false);
      expect(isOverdue(new Date("2026-10-01"), 100, true, now)).toBe(false);
    });
  });

  describe("projectFinancials", () => {
    const inv = (total: number, paid: number[]) => ({ total, payments: paid });

    it("tanpa invoice = belum dibayar", () => {
      const f = projectFinancials([], 2, 0);
      expect(f.paymentStatus).toBe("UNPAID");
      expect(f.invoiced.toFixed(2)).toBe("0.00");
    });
    it("invoice terbit tidak dihitung sebagai kas", () => {
      const f = projectFinancials([inv(112, [])], 2, 1);
      expect(f.invoiced.toFixed(2)).toBe("112.00");
      expect(f.received.toFixed(2)).toBe("0.00");
      expect(f.paymentStatus).toBe("UNPAID");
    });
    it("termin 1 lunas tetapi termin 2 belum ditagih = dibayar sebagian", () => {
      const f = projectFinancials([inv(112, [112])], 2, 1);
      expect(f.paymentStatus).toBe("PARTIALLY_PAID");
    });
    it("semua termin ditagih dan lunas = lunas", () => {
      const f = projectFinancials([inv(112, [112]), inv(224, [100, 124])], 2, 2);
      expect(f.paymentStatus).toBe("PAID");
      expect(f.outstanding.toFixed(2)).toBe("0.00");
    });
    it("pembayaran tidak dihitung dobel sebagai pendapatan", () => {
      const f = projectFinancials([inv(100, [40, 60])], 1, 1);
      expect(f.invoiced.toFixed(2)).toBe("100.00");
      expect(f.received.toFixed(2)).toBe("100.00");
    });
  });

  describe("actualProfit", () => {
  it("menghitung laba dan margin", () => {
    const r = actualProfit("112000000", "80000000");
    expect(r.profit.toFixed(2)).toBe("32000000.00");
    expect(r.margin?.toFixed(2)).toBe("28.57");
  });
  it("pendapatan 0: laba negatif, margin null (tanpa error)", () => {
    const r = actualProfit(0, "5000000");
    expect(r.profit.toFixed(2)).toBe("-5000000.00");
    expect(r.margin).toBeNull();
  });
  it("biaya 0 = margin 100%", () => {
    expect(actualProfit("100", 0).margin?.toFixed(2)).toBe("100.00");
  });
});