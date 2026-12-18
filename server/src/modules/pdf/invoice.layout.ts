import { Moneyish, Numish, blank, cleanTermName, longDate, pct, rupiah, terbilangRupiah, titleCase } from "./format";
import { Doc, L, W, field, para, rich, signOff, table, totals } from "./helpers";

export type InvoicePdfData = {
  co: {
    companyName: string;
    signerName: string | null;
    signerTitle: string | null;
    bankName: string | null;
    bankAccountNumber: string | null;
    bankAccountHolder: string | null;
  };
  client: { companyName: string; contactPerson: string; address: string | null; taxId: string | null };
  project: { code: string; name: string };
  mouNumber: string;
  term: { sequence: number; name: string; percentage: Numish | null };
  invoice: {
    invoiceNumber: string;
    invoiceDate: Date;
    dueDate: Date;
    subtotal: Moneyish;
    ppnRate: Numish;
    ppnAmount: Moneyish;
    total: Moneyish;
    notes: string | null;
  };
  faktur: { fakturNumber: string; fakturDate: Date } | null;
  paid: Moneyish;
  outstanding: Moneyish;
  hasPayments: boolean;
};

export function layoutInvoice(doc: Doc, d: InvoicePdfData) {
  const { co, client, project, invoice: inv, term } = d;
  const me = titleCase(co.companyName);
  const meta = { labelW: 85, indent: 0 };
  const valW = 130;

  doc.font("Times-Bold").fontSize(14).text("INVOICE", L, doc.y, { width: W, align: "center" });
  doc.y += 14;

  field(doc, null, "No. Invoice", [{ b: inv.invoiceNumber }], meta);
  field(doc, null, "Tanggal", [longDate(inv.invoiceDate)], meta);
  field(doc, null, "Jatuh Tempo", [longDate(inv.dueDate)], meta);
  field(doc, null, "Proyek", [`${project.code} · ${project.name}`], meta);
  doc.y += 10;

  rich(doc, [{ b: "Ditagihkan kepada:" }]);
  rich(doc, [{ b: client.companyName }]);
  rich(doc, [`Up. ${client.contactPerson}`]);
  if (client.address) rich(doc, [client.address]);
  if (client.taxId) rich(doc, [`NPWP: ${client.taxId}`]);
  doc.y += 12;

  const desc =
    `Termin ${term.sequence}${term.percentage !== null ? ` (${pct(term.percentage)})` : ""} – ${cleanTermName(term.name)}\n` +
    `Proyek: ${project.name}\nRef. MOU: ${d.mouNumber}`;
  table(doc, L, [30, W - 30 - valW, valW], ["No", "Deskripsi", "Jumlah"], [["1", desc, rupiah(inv.subtotal)]], ["center", "left", "right"]);

  const rows = [
    { label: "DPP (nilai termin)", value: rupiah(inv.subtotal) },
    { label: `PPN ${pct(inv.ppnRate)}`, value: rupiah(inv.ppnAmount) },
    { label: "Total Tagihan", value: rupiah(inv.total), bold: true },
  ];
  if (d.hasPayments) {
    rows.push({ label: "Sudah dibayar", value: rupiah(d.paid) });
    rows.push({ label: "Sisa Tagihan", value: rupiah(d.outstanding), bold: true });
  }
  totals(doc, L, W - valW, valW, rows);
  doc.y += 10;

  field(doc, null, "Terbilang", [{ b: terbilangRupiah(inv.total) }], { labelW: 70, indent: 0 });
  if (d.faktur) {
    field(doc, null, "Faktur Pajak", [`${d.faktur.fakturNumber} (${longDate(d.faktur.fakturDate)})`], { labelW: 70, indent: 0 });
  }
  doc.y += 6;

  if (co.bankName && co.bankAccountNumber) {
    para(doc, [{ b: "Pembayaran ditransfer ke:" }], { align: "left" });
    field(doc, null, "Bank", [co.bankName], { labelW: 85, indent: 18 });
    field(doc, null, "No. Rekening", [{ b: co.bankAccountNumber }], { labelW: 85, indent: 18 });
    field(doc, null, "Atas Nama", [co.bankAccountHolder?.trim() || me], { labelW: 85, indent: 18 });
    doc.y += 6;
  }
  if (inv.notes?.trim()) {
    para(doc, [{ b: "Catatan: " }, inv.notes.trim()], { align: "left" });
  }

  para(doc, "Mohon pembayaran dilakukan paling lambat pada tanggal jatuh tempo. Terima kasih atas kerja sama Anda.", { align: "left" });
  signOff(doc, { lines: ["Hormat kami,", me], name: blank(co.signerName, 24), role: co.signerTitle ?? "" });
}