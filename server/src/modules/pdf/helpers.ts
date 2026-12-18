import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";

export type Doc = PDFKit.PDFDocument;
export type Part = string | { b: string };
export type Company = {
  companyName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
};

export const L = 72; // margin kiri/kanan (2,54 cm)
export const W = 595.28 - 2 * L;
export const FS = 11;
const R = "Times-Roman";
const B = "Times-Bold";
const IND = 18;
const GAP = 6; // jarak antar paragraf

function findLogo(): string | null {
  const candidates = [
    path.resolve(__dirname, "../../../assets/logo.png"), // server/assets/logo.png
    path.resolve(process.cwd(), "assets/logo.png"),
    path.resolve(process.cwd(), "server/assets/logo.png"),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

// Kop surat dan footer digambar di semua halaman setelah isi selesai (bufferPages).
function drawLetterhead(doc: Doc, co: Company, logo: string | null) {
  const pageW = doc.page.width;
  const bottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0; // cegah halaman baru otomatis saat menulis footer
  doc.save();
  doc.fillColor("#000");

  // Dengan logo: teks di tengah area sebelah kanan logo (seperti template Word).
  // Tanpa logo: teks di tengah halaman.
  const tx = logo ? 150 : L;
  const tw = logo ? 390 : pageW - 2 * L;
  if (logo) doc.image(logo, 64, 36, { width: 86 });

  doc
    .font(B)
    .fontSize(16)
    .text(co.companyName, tx, 40, { width: tw, align: "center" });
  doc.font(R).fontSize(10);
  let y = 62;
  for (const line of [co.email, co.phone]) {
    if (line) {
      doc.text(line, tx, y, { width: tw, align: "center" });
      y += 12;
    }
  }
  doc.text(co.address ?? "", tx, y, { width: tw, align: "center" });
  doc.lineWidth(1.5).moveTo(0, 125).lineTo(pageW, 125).stroke("#000");

  doc.lineWidth(1).moveTo(0, 770).lineTo(pageW, 770).stroke("#000");
  doc
    .font(R)
    .fontSize(10)
    .text(co.address ?? "", L, 777, {
      width: pageW - 2 * L,
      align: "center",
    });

  doc.restore();
  doc.page.margins.bottom = bottom;
}

export function renderPdf(
  co: Company,
  title: string,
  build: (doc: Doc) => void,
  logoPath?: string | null,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const logo = logoPath && fs.existsSync(logoPath) ? logoPath : findLogo();
    if (!logo)
      console.warn(
        "[pdf] server/assets/logo.png tidak ditemukan, PDF dibuat tanpa logo.",
      );
    const doc = new PDFDocument({
      size: "A4",
      bufferPages: true,
      margins: { top: 140, bottom: 85, left: L, right: L },
      info: { Title: title, Author: co.companyName },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    try {
      build(doc);
      const { start, count } = doc.bufferedPageRange();
      for (let i = start; i < start + count; i++) {
        doc.switchToPage(i);
        drawLetterhead(doc, co, logo);
      }
      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}

const lineH = (doc: Doc, gap = 2) =>
  doc.font(R).fontSize(FS).currentLineHeight() + gap;

export function ensure(doc: Doc, h: number) {
  if (doc.y + h > doc.page.height - doc.page.margins.bottom) doc.addPage();
}

type Align = "left" | "center" | "justify";
type RichOpts = { x?: number; width?: number; align?: Align; gap?: number };

// Penata teks sendiri: mendukung potongan tebal di tengah kalimat, rata tengah, dan rata kiri-kanan.
// (Fitur "continued" bawaan pdfkit menimpa teks dan menghilangkan spasi pada kasus ini.)
export function rich(doc: Doc, parts: Part[], o: RichOpts = {}) {
  const x = o.x ?? L;
  const width = o.width ?? L + W - x;
  const align = o.align ?? "left";
  const lh = lineH(doc, o.gap ?? 2);
  const space = doc.font(R).fontSize(FS).widthOfString(" ");

  type Atom = { t: string; b: boolean; w: number; glue: boolean };
  const atoms: Atom[] = [];
  let pending = true;
  for (const p of parts) {
    const b = typeof p !== "string";
    doc.font(b ? B : R).fontSize(FS);
    for (const seg of (b ? p.b : p).split(/(\s+)/)) {
      if (!seg) continue;
      if (/^\s+$/.test(seg)) {
        pending = true;
        continue;
      }
      atoms.push({ t: seg, b, w: doc.widthOfString(seg), glue: !pending });
      pending = false;
    }
  }

  // Satu "unit" = kata (bisa terdiri dari beberapa potongan yang menempel tanpa spasi).
  const units: Atom[][] = [];
  for (const a of atoms) {
    if (a.glue && units.length) units[units.length - 1].push(a);
    else units.push([a]);
  }
  const uw = (u: Atom[]) => u.reduce((s, a) => s + a.w, 0);

  const lines: Atom[][][] = [];
  let cur: Atom[][] = [];
  let curW = 0;
  for (const u of units) {
    const w = uw(u);
    if (cur.length && curW + space + w > width) {
      lines.push(cur);
      cur = [u];
      curW = w;
    } else {
      curW += (cur.length ? space : 0) + w;
      cur.push(u);
    }
  }
  if (cur.length) lines.push(cur);

  const maxY = () => doc.page.height - doc.page.margins.bottom;
  let y = doc.y;
  lines.forEach((line, li) => {
    if (y + lh > maxY()) {
      doc.addPage();
      y = doc.y;
    }
    const natural =
      line.reduce((s, u) => s + uw(u), 0) + space * (line.length - 1);
    let gapW = space;
    let cx = x;
    if (align === "center") cx = x + (width - natural) / 2;
    else if (align === "justify" && li < lines.length - 1 && line.length > 1)
      gapW = space + (width - natural) / (line.length - 1);
    for (const u of line) {
      for (const a of u) {
        doc
          .font(a.b ? B : R)
          .fontSize(FS)
          .text(a.t, cx, y, { lineBreak: false });
        cx += a.w;
      }
      cx += gapW;
    }
    y += lh;
  });
  doc.x = L;
  doc.y = y;
}

export function para(doc: Doc, parts: string | Part[], o: RichOpts = {}) {
  rich(doc, typeof parts === "string" ? [parts] : parts, {
    align: "justify",
    ...o,
  });
  doc.y += GAP;
}

export function pasal(doc: Doc, no: number, title: string) {
  ensure(doc, 70);
  doc.y += GAP;
  rich(doc, [{ b: `Pasal ${no}` }], { align: "center" });
  rich(doc, [{ b: title }], { align: "center" });
  doc.y += 4;
}

export function numbered(doc: Doc, n: string, parts: Part[]) {
  ensure(doc, lineH(doc) * 2 + 4);
  const y = doc.y;
  doc.font(R).fontSize(FS).text(`${n}.`, L, y, { lineBreak: false });
  doc.y = y;
  rich(doc, parts, { x: L + IND, align: "justify" });
  doc.y += 4;
}

// Baris "Label : isi" dengan kolom sejajar (pengganti tab di Word).
export function field(
  doc: Doc,
  n: string | null,
  label: string,
  value: Part[],
  o: { labelW: number; indent: number },
) {
  const x0 = L + o.indent;
  const vx = x0 + o.labelW + 10;
  ensure(doc, lineH(doc) * 2 + 4);
  const y = doc.y;
  doc.font(R).fontSize(FS);
  if (n) doc.text(`${n}.`, L, y, { lineBreak: false });
  doc.text(label, x0, y, { lineBreak: false });
  doc.text(":", x0 + o.labelW, y, { lineBreak: false });
  doc.y = y;
  rich(doc, value, { x: vx });
  doc.y += 3;
}

type CellAlign = "left" | "right" | "center";

export function table(
  doc: Doc,
  x0: number,
  widths: number[],
  header: string[],
  rows: string[][],
  aligns: CellAlign[] = [],
) {
  const pad = 4;
  const drawRow = (cells: string[], bold: boolean) => {
    doc.font(bold ? B : R).fontSize(10.5);
    const h =
      Math.max(
        ...cells.map((c, i) =>
          doc.heightOfString(c || " ", { width: widths[i] - 2 * pad }),
        ),
      ) +
      2 * pad;
    ensure(doc, h);
    const y = doc.y;
    let x = x0;
    cells.forEach((c, i) => {
      doc.lineWidth(0.5);
      if (bold) doc.rect(x, y, widths[i], h).fillAndStroke("#e5e7eb", "#000");
      else doc.rect(x, y, widths[i], h).stroke("#000");
      doc
        .fillColor("#000")
        .font(bold ? B : R)
        .fontSize(10.5)
        .text(c, x + pad, y + pad, {
          width: widths[i] - 2 * pad,
          align: aligns[i] ?? "left",
        });
      x += widths[i];
    });
    doc.y = y + h;
  };
  drawRow(header, true);
  rows.forEach((r) => drawRow(r, false));
  doc.x = L;
}

// Baris total di bawah tabel: label rata kanan di kolom kiri, nilai di kolom kanan.
export function totals(
  doc: Doc,
  x0: number,
  labelW: number,
  valueW: number,
  rows: { label: string; value: string; bold?: boolean }[],
) {
  const pad = 4;
  for (const r of rows) {
    doc.font(r.bold ? B : R).fontSize(10.5);
    const h =
      doc.heightOfString(r.label, { width: labelW - 2 * pad }) + 2 * pad;
    ensure(doc, h);
    const y = doc.y;
    doc.lineWidth(0.5);
    if (r.bold)
      doc
        .rect(x0, y, labelW + valueW, h)
        .fillAndStroke("#f3f4f6", "#000");
    else doc.rect(x0, y, labelW + valueW, h).stroke("#000");
    doc
      .moveTo(x0 + labelW, y)
      .lineTo(x0 + labelW, y + h)
      .stroke("#000");
    doc.fillColor("#000").font(r.bold ? B : R).fontSize(10.5);
    doc.text(r.label, x0 + pad, y + pad, {
      width: labelW - 2 * pad,
      align: "right",
    });
    doc.text(r.value, x0 + labelW + pad, y + pad, {
      width: valueW - 2 * pad,
      align: "right",
    });
    doc.y = y + h;
  }
  doc.x = L;
}

// Blok penutup di sisi kanan: "Hormat kami," / perusahaan / ruang tanda tangan / nama / jabatan.
export function signOff(
  doc: Doc,
  o: { lines: string[]; name: string; role: string },
) {
  const w = 200;
  const x = L + W - w;
  ensure(doc, 130);
  doc.y += 8;
  let y = doc.y;
  for (const l of o.lines) {
    doc.font(R).fontSize(FS).text(l, x, y, { width: w, align: "center" });
    y = doc.y;
  }
  y += 62; // ruang tanda tangan dan materai
  doc.font(B).fontSize(FS).text(o.name, x, y, { width: w, align: "center" });
  doc.font(R).fontSize(FS).text(o.role, x, doc.y, { width: w, align: "center" });
  doc.x = L;
}

export function signatures(
  doc: Doc,
  left: { name: string; role: string },
  right: { name: string; role: string },
) {
  ensure(doc, 170);
  const colW = W / 2;
  const y = doc.y + 8;
  doc.font(B).fontSize(FS);
  doc.text("PIHAK PERTAMA", L, y, { width: colW, align: "center" });
  doc.text("PIHAK KEDUA", L + colW, y, { width: colW, align: "center" });
  const ny = y + 90; // ruang tanda tangan dan materai
  const col = (s: { name: string; role: string }, x: number) => {
    doc
      .font(B)
      .fontSize(FS)
      .text(s.name, x + 6, ny, { width: colW - 12, align: "center" });
    doc
      .font(R)
      .fontSize(FS)
      .text(s.role, x + 6, doc.y, { width: colW - 12, align: "center" });
    return doc.y;
  };
  const a = col(left, L);
  const b = col(right, L + colW);
  doc.x = L;
  doc.y = Math.max(a, b);
}