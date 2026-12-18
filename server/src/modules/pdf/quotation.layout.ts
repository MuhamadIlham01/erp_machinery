import { Moneyish, Numish, blank, longDate, pct, rupiah, titleCase } from "./format";
import { Doc, L, W, field, numbered, para, rich, signOff, table, totals } from "./helpers";

export type QuotationPdfData = {
  co: { companyName: string; signerName: string | null; signerTitle: string | null };
  client: { companyName: string; contactPerson: string; address: string | null };
  project: { name: string; description: string | null };
  quotation: { number: string; version: number; quotationDate: Date; validUntil: Date | null; amount: Moneyish; notes: string | null };
  ppnRate: Numish;
  ppnAmount: Moneyish;
  total: Moneyish;
};

export function layoutQuotation(doc: Doc, d: QuotationPdfData) {
  const { co, client, project, quotation: q } = d;
  const me = titleCase(co.companyName);
  const meta = { labelW: 75, indent: 0 };
  const valW = 130;

  doc.font("Times-Bold").fontSize(14).text("SURAT PENAWARAN", L, doc.y, { width: W, align: "center" });
  doc.y += 14;

  field(doc, null, "Nomor", [q.version > 1 ? `${q.number} (revisi ${q.version - 1})` : q.number], meta);
  field(doc, null, "Tanggal", [longDate(q.quotationDate)], meta);
  if (q.validUntil) field(doc, null, "Berlaku s.d.", [longDate(q.validUntil)], meta);
  field(doc, null, "Perihal", [{ b: `Penawaran ${project.name}` }], meta);
  doc.y += 10;

  rich(doc, ["Kepada Yth."]);
  rich(doc, [{ b: client.companyName }]);
  rich(doc, [`Up. ${client.contactPerson}`]);
  if (client.address) rich(doc, [client.address]);
  rich(doc, ["Di tempat"]);
  doc.y += 12;

  para(doc, "Dengan hormat,", { align: "left" });
  para(doc, `Bersama ini ${me} mengajukan penawaran dengan rincian sebagai berikut:`);

  const desc = project.description?.trim() ? `${project.name}\n${project.description.trim().slice(0, 600)}` : project.name;
  table(doc, L, [30, W - 30 - valW, valW], ["No", "Deskripsi", "Jumlah"], [["1", desc, rupiah(q.amount)]], ["center", "left", "right"]);
  totals(doc, L, W - valW, valW, [
    { label: "Harga (belum termasuk PPN)", value: rupiah(q.amount) },
    { label: `PPN ${pct(d.ppnRate)}`, value: rupiah(d.ppnAmount) },
    { label: "Total termasuk PPN", value: rupiah(d.total), bold: true },
  ]);
  doc.y += 12;

  para(doc, [{ b: "Ketentuan:" }], { align: "left" });
  let n = 1;
  numbered(doc, String(n++), [`Harga di atas belum termasuk PPN. PPN ${pct(d.ppnRate)} ditagihkan sesuai ketentuan yang berlaku.`]);
  if (q.validUntil) numbered(doc, String(n++), [`Penawaran ini berlaku sampai dengan ${longDate(q.validUntil)}.`]);
  if (q.notes?.trim()) numbered(doc, String(n++), [q.notes.trim()]);
  doc.y += 6;

  para(doc, "Demikian penawaran ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.");
  signOff(doc, { lines: ["Hormat kami,", me], name: blank(co.signerName, 24), role: co.signerTitle ?? "" });
}