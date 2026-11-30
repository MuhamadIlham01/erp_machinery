import { Moneyish, blank, cleanTermName, dateParts, pct, roman, rupiah, titleCase } from "./format";
import { Doc, L, W, field, numbered, para, pasal, rich, signatures, table } from "./helpers";

// Template asli tidak menyebut PPN. Hapus teks ini jika tidak diinginkan.
const VALUE_NOTE = " (belum termasuk PPN)";

const DEFAULT_SPECS = ["Tipe Mesin", "Dimensi Area Kerja", "Daya / Power", "Kontroler", "Kecepatan Spindle", "Aksesoris Tambahan", "Negara Asal / Merek"];

export type MouPdfData = {
  co: { companyName: string; address: string | null; legalAddress: string | null; signerName: string | null; signerTitle: string | null };
  client: { companyName: string; address: string | null };
  mou: {
    subject: string;
    totalValue: Moneyish;
    signedDate: Date | null;
    signingPlace: string | null;
    clientSignerName: string | null;
    clientSignerTitle: string | null;
    itemType: string | null;
    itemQty: string | null;
    deliveryEstimate: string | null;
    installationAddress: string | null;
    warrantyPeriod: string | null;
    disputeForum: string | null;
    validityDays: number | null;
    specs: unknown;
    terms: { sequence: number; name: string; percentage: string | number | { toNumber(): number } | null; timing: string | null }[];
  };
};

export function layoutMou(doc: Doc, { co, client, mou }: MouPdfData) {
  const me = titleCase(co.companyName);
  const d = mou.signedDate ? dateParts(mou.signedDate) : null;
  const specsRaw = Array.isArray(mou.specs) ? (mou.specs as { item?: string; value?: string | null }[]) : [];
  const specs = specsRaw.length
    ? specsRaw.map((s) => [s.item ?? "", s.value ?? ""])
    : DEFAULT_SPECS.map((item) => [item, item === "Tipe Mesin" ? (mou.itemType ?? "") : ""]);
  const kv = { labelW: 70, indent: 18 };
  const item = { labelW: 135, indent: 18 };

  // ---- Judul ----
  doc.font("Times-Bold").fontSize(13).text("NOTA KESEPAHAMAN", L, doc.y, { width: W, align: "center" });
  doc.text("(MEMORANDUM OF UNDERSTANDING)", L, doc.y, { width: W, align: "center" });
  doc.y += 12;
  rich(doc, [{ b: `PENGADAAN ${mou.subject.toUpperCase()}` }, " ANTARA ", { b: me }, " DENGAN ", { b: client.companyName }], { align: "center" });
  doc.y += 14;

  // ---- Pembukaan ----
  para(
    doc,
    `Pada hari ini, ${d?.day ?? blank(null, 10)}, tanggal ${d?.date ?? blank(null, 6)} bulan ${d?.month ?? blank(null, 10)} tahun ${d?.year ?? blank(null, 6)}, bertempat di ${blank(mou.signingPlace)}, yang bertanda tangan di bawah ini:`,
  );

  para(doc, [{ b: "1. PIHAK PERTAMA" }], { align: "left" });
  field(doc, null, "Nama", [blank(co.signerName)], kv);
  field(doc, null, "Jabatan", [blank(co.signerTitle)], kv);
  field(doc, null, "Perusahaan", [me], kv);
  field(doc, null, "Alamat", [co.legalAddress ?? co.address ?? blank(null)], kv);
  doc.y += 3;
  para(doc, `Dalam hal ini bertindak untuk dan atas nama ${me}, selanjutnya disebut sebagai “PIHAK PERTAMA”.`);

  para(doc, [{ b: "2. PIHAK KEDUA" }], { align: "left" });
  field(doc, null, "Nama", [blank(mou.clientSignerName)], kv);
  field(doc, null, "Jabatan", [blank(mou.clientSignerTitle)], kv);
  field(doc, null, "Perusahaan", [client.companyName], kv);
  field(doc, null, "Alamat", [blank(client.address)], kv);
  doc.y += 3;
  para(doc, `Dalam hal ini bertindak untuk dan atas nama ${client.companyName}, selanjutnya disebut sebagai “PIHAK KEDUA”.`);

  para(
    doc,
    "PIHAK PERTAMA dan PIHAK KEDUA secara bersama-sama disebut “PARA PIHAK”, dan secara sendiri-sendiri disebut “Pihak”, dengan ini sepakat untuk mengikatkan diri dalam Nota Kesepahaman (“MOU”) dengan ketentuan sebagai berikut:",
  );

  // ---- Pasal 1 ----
  pasal(doc, 1, "LATAR BELAKANG DAN TUJUAN");
  numbered(doc, "1", ["PIHAK PERTAMA adalah perusahaan yang bergerak di bidang distribusi dan penyediaan mesin CNC (Computer Numerical Control) berikut layanan purna jual."]);
  numbered(doc, "2", ["PIHAK KEDUA bermaksud untuk melakukan pengadaan mesin CNC guna menunjang kebutuhan operasional/produksi PIHAK KEDUA."]);
  numbered(doc, "3", ["MOU ini dibuat sebagai dasar awal kesepahaman PARA PIHAK sebelum dituangkan lebih lanjut dalam Perjanjian Jual Beli/Perjanjian Kerja Sama yang mengikat secara hukum."]);

  // ---- Pasal 2 ----
  pasal(doc, 2, "RUANG LINGKUP KERJA SAMA");
  field(doc, "1", "Jenis dan tipe mesin", [{ b: blank(mou.itemType) }], item);
  field(doc, "2", "Jumlah unit", [{ b: blank(mou.itemQty) }], item);
  field(doc, "3", "Spesifikasi teknis", ["sebagaimana tercantum dalam Lampiran 1 (Spesifikasi Teknis) yang merupakan bagian tidak terpisahkan dari MOU ini."], item);
  numbered(doc, "4", ["Ruang lingkup dapat mencakup pengadaan unit, instalasi, pelatihan operator (training), serta layanan purna jual (garansi dan maintenance) sebagaimana diatur dalam Pasal 5."]);

  // ---- Pasal 3 ----
  pasal(doc, 3, "NILAI DAN TERMIN PEMBAYARAN");
  field(doc, "1", "Total nilai transaksi", [{ b: rupiah(mou.totalValue) }, VALUE_NOTE], item);
  numbered(doc, "2", ["Termin pembayaran disepakati sebagai berikut:"]);
  const rows = mou.terms.length
    ? mou.terms.map((t) => [
        roman(t.sequence),
        t.percentage !== null ? `${pct(t.percentage)} – ${cleanTermName(t.name)}` : cleanTermName(t.name),
        blank(t.timing, 20),
      ])
    : [["—", "Termin belum diatur", "—"]];
  table(doc, L + 18, [55, 170, W - 18 - 225], ["Termin", "Persentase", "Waktu Pembayaran"], rows);
  doc.y += 8;

  // ---- Pasal 4 ----
  pasal(doc, 4, "JADWAL PENGIRIMAN DAN INSTALASI");
  field(doc, "1", "Estimasi waktu pengiriman", [{ b: blank(mou.deliveryEstimate) }], item);
  field(doc, "2", "Lokasi instalasi", [{ b: blank(mou.installationAddress) }], item);
  numbered(doc, "3", ["PIHAK PERTAMA bertanggung jawab atas proses instalasi dan uji coba (commissioning) mesin hingga dapat beroperasi dengan baik."]);

  // ---- Pasal 5 ----
  pasal(doc, 5, "GARANSI DAN LAYANAN PURNA JUAL");
  field(doc, "1", "Masa garansi", [{ b: blank(mou.warrantyPeriod) }], item);
  numbered(doc, "2", ["Garansi mencakup kerusakan akibat cacat produksi/komponen, di luar kerusakan akibat kelalaian pengoperasian oleh PIHAK KEDUA."]);
  numbered(doc, "3", ["PIHAK PERTAMA menyediakan layanan maintenance dan dukungan teknis melalui tim maintenance internal, baik selama maupun setelah masa garansi berakhir (dengan skema biaya terpisah apabila di luar masa garansi)."]);

  // ---- Pasal 6 ----
  pasal(doc, 6, "HAK DAN KEWAJIBAN PARA PIHAK");
  numbered(doc, "1", ["PIHAK PERTAMA wajib menyerahkan mesin sesuai spesifikasi, jadwal, dan kualitas yang disepakati."]);
  numbered(doc, "2", ["PIHAK KEDUA wajib melakukan pembayaran sesuai termin yang disepakati pada Pasal 3."]);
  numbered(doc, "3", ["PIHAK KEDUA wajib menyediakan akses lokasi dan kondisi kelistrikan/infrastruktur pendukung yang sesuai kebutuhan instalasi mesin."]);

  // ---- Pasal 7 ----
  pasal(doc, 7, "KERAHASIAAN");
  numbered(doc, "1", ["PARA PIHAK sepakat untuk menjaga kerahasiaan seluruh informasi bisnis, teknis, dan komersial yang diperoleh selama proses kerja sama ini, dan tidak akan mengungkapkannya kepada pihak ketiga tanpa persetujuan tertulis dari Pihak lainnya."]);

  // ---- Pasal 8 ----
  pasal(doc, 8, "KEADAAN MEMAKSA (FORCE MAJEURE)");
  numbered(doc, "1", ["Yang dimaksud force majeure dalam MOU ini adalah kejadian di luar kemampuan dan kendali PARA PIHAK, termasuk namun tidak terbatas pada bencana alam, kebakaran, kebijakan pemerintah, kerusuhan, pandemi, dan gangguan rantai pasok internasional (termasuk keterlambatan impor)."]);
  numbered(doc, "2", ["Pihak yang mengalami force majeure wajib memberitahukan Pihak lainnya secara tertulis selambat-lambatnya 7 (tujuh) hari kerja sejak kejadian tersebut berlangsung."]);

  // ---- Pasal 9 ----
  pasal(doc, 9, "PENYELESAIAN PERSELISIHAN");
  numbered(doc, "1", ["Segala perselisihan yang timbul dari MOU ini akan diselesaikan terlebih dahulu secara musyawarah untuk mufakat oleh PARA PIHAK."]);
  numbered(doc, "2", ["Apabila musyawarah tidak mencapai kesepakatan, PARA PIHAK sepakat untuk menyelesaikannya melalui ", { b: blank(mou.disputeForum, 30) }, "."]);

  // ---- Pasal 10 ----
  pasal(doc, 10, "MASA BERLAKU DAN SIFAT MOU");
  numbered(doc, "1", ["MOU ini berlaku sejak tanggal ditandatangani dan bersifat sebagai kesepahaman awal yang akan ditindaklanjuti dengan Perjanjian Jual Beli/Kontrak Kerja Sama tersendiri yang lebih rinci dan mengikat secara hukum."]);
  numbered(doc, "2", [
    "MOU ini berlaku selama ",
    { b: `${mou.validityDays ?? blank(null, 8)} hari kalender` },
    " sejak tanggal ditandatangani, dan dapat diperpanjang atas kesepakatan tertulis PARA PIHAK.",
  ]);

  // ---- Penutup & tanda tangan ----
  doc.y += 6;
  para(doc, "Demikian MOU ini dibuat dan ditandatangani oleh PARA PIHAK dalam keadaan sadar tanpa paksaan dari pihak manapun, dibuat rangkap 2 (dua), bermaterai cukup, dan masing-masing mempunyai kekuatan hukum yang sama.");
  signatures(
    doc,
    { name: blank(co.signerName), role: `${co.signerTitle ?? ""} – ${me}` },
    { name: blank(mou.clientSignerName), role: `${mou.clientSignerTitle ?? "................"} – ${client.companyName}` },
  );

  // ---- Lampiran 1 ----
  doc.addPage();
  doc.font("Times-Bold").fontSize(13).text("LAMPIRAN 1 – SPESIFIKASI TEKNIS MESIN", L, doc.y, { width: W });
  doc.y += 12;
  table(doc, L, [170, W - 170], ["Item", "Keterangan"], specs);
}