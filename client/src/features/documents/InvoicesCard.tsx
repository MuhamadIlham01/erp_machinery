import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { api, downloadFile } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { formatDate, formatIDR } from "../../lib/format";
import { paymentStatusMeta } from "../../lib/labels";
import type { Invoice, Mou } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { FakturModal } from "./FakturModal";
import { InvoiceFormModal } from "./InvoiceFormModal";
import { PaymentModal } from "./PaymentModal";
import { VoidInvoiceModal } from "./VoidInvoiceModal";

type Confirm = { title: string; message: string; run: () => Promise<void> };
type Props = {
  projectId: string;
  mou: Mou | null;
  invoices: Invoice[];
  loading: boolean;
  error: string;
  onChanged: () => void;
};

export function InvoicesCard({
  projectId,
  mou,
  invoices,
  loading,
  error,
  onChanged,
}: Props) {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [issuing, setIssuing] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [fakturFor, setFakturFor] = useState<Invoice | null>(null);
  const [voiding, setVoiding] = useState<Invoice | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pdfError, setPdfError] = useState("");

  async function downloadPdf(inv: Invoice) {
    setPdfError("");
    try {
      await downloadFile(`/invoices/${inv.id}/pdf`, `${inv.invoiceNumber}.pdf`);
    } catch (e) {
      setPdfError(e instanceof Error ? e.message : "Gagal mengunduh PDF");
    }
  }

  const signed = mou?.status === "SIGNED";
  const billable =
    mou?.terms.filter((t) => !t.invoice || t.invoice.status === "VOID") ?? [];

  const done = () => {
    setIssuing(false);
    setEditing(null);
    setPaying(null);
    setFakturFor(null);
    setVoiding(null);
    onChanged();
  };

  return (
    <Card
      title="Invoice, Faktur Pajak & Pembayaran"
      action={
        <Button
          variant="secondary"
          onClick={() => setIssuing(true)}
          disabled={!signed || billable.length === 0}
        >
          <Plus size={14} className="mr-1" /> Terbitkan Invoice
        </Button>
      }
    >
      {(error || pdfError) && (
        <p className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error || pdfError}
        </p>
      )}
      {!signed && (
        <p className="mb-3 text-xs text-gray-500">
          Invoice bisa diterbitkan setelah MOU ditandatangani dan termin diatur.
        </p>
      )}
      {signed && mou && (
        <p className="mb-3 text-xs text-gray-500">
          {billable.length === 0
            ? "Semua termin sudah ditagih."
            : `${billable.length} dari ${mou.terms.length} termin belum ditagih.`}
        </p>
      )}
      {loading && invoices.length === 0 && (
        <p className="text-sm text-gray-500">Memuat...</p>
      )}
      {!loading && invoices.length === 0 && signed && (
        <p className="text-sm text-gray-500">Belum ada invoice.</p>
      )}

      <div className="space-y-4">
        {invoices.map((inv) => {
          const voided = inv.status === "VOID";
          const ps = inv.paymentStatus
            ? paymentStatusMeta[inv.paymentStatus]
            : null;
          return (
            <div
              key={inv.id}
              className={`space-y-3 rounded-md border border-gray-200 p-4 ${
                voided ? "bg-gray-50 opacity-75" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm">{inv.invoiceNumber}</span>
                  <span className="text-xs text-gray-500">
                    Termin {inv.paymentTerm.sequence} · {inv.paymentTerm.name}
                  </span>
                  {voided && <Badge tone="red">Void</Badge>}
                  {ps && <Badge tone={ps.tone}>{ps.label}</Badge>}
                  {inv.overdue && <Badge tone="red">Lewat jatuh tempo</Badge>}
                </div>
                {!voided && (
                  <div className="flex flex-wrap gap-2">
                    {Number(inv.outstanding) > 0 && (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => downloadPdf(inv)}
                        >
                          <Download size={14} className="mr-1" /> PDF
                        </Button>
                        <Button onClick={() => setPaying(inv)}>
                          Catat Pembayaran
                        </Button>
                      </>
                    )}
                    {!inv.faktur && (
                      <Button
                        variant="secondary"
                        onClick={() => setFakturFor(inv)}
                      >
                        Input Faktur
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => setEditing(inv)}
                      aria-label="Edit invoice"
                    >
                      <Pencil size={14} />
                    </Button>
                    {isAdmin && inv.payments.length === 0 && (
                      <Button variant="danger" onClick={() => setVoiding(inv)}>
                        Void
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <dl className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <Info label="Tanggal invoice">
                  {formatDate(inv.invoiceDate)}
                </Info>
                <Info label="Jatuh tempo">{formatDate(inv.dueDate)}</Info>
                <Info label="DPP">{formatIDR(inv.subtotal)}</Info>
                <Info label={`PPN ${Number(inv.ppnRate)}%`}>
                  {formatIDR(inv.ppnAmount)}
                </Info>
                <Info label="Total tagihan">
                  <span className="font-semibold">{formatIDR(inv.total)}</span>
                </Info>
                <Info label="Terbayar">{formatIDR(inv.amountPaid)}</Info>
                <Info label="Sisa">
                  {voided ? "—" : formatIDR(inv.outstanding)}
                </Info>
                <Info label="Catatan">{inv.notes}</Info>
              </dl>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-gray-500">Faktur pajak:</span>
                {inv.faktur ? (
                  <>
                    <span className="font-mono text-xs">
                      {inv.faktur.fakturNumber}
                    </span>
                    <span className="text-xs text-gray-500">
                      ({formatDate(inv.faktur.fakturDate)})
                    </span>
                    {isAdmin && (
                      <button
                        aria-label="Hapus faktur"
                        className="text-gray-400 hover:text-red-600"
                        onClick={() =>
                          setConfirm({
                            title: "Hapus faktur pajak?",
                            message: `Faktur ${inv.faktur!.fakturNumber} akan dihapus dari catatan. Anda bisa menginput ulang nomor yang benar.`,
                            run: () =>
                              api(`/fakturs/${inv.faktur!.id}`, {
                                method: "DELETE",
                              }),
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-gray-400">Belum diinput</span>
                )}
              </div>

              {inv.payments.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead>
                      <tr className="text-left text-gray-500">
                        <th className="py-1 pr-4 font-medium">Tanggal bayar</th>
                        <th className="py-1 pr-4 text-right font-medium">
                          Jumlah
                        </th>
                        <th className="py-1 pr-4 font-medium">Metode</th>
                        <th className="py-1 pr-4 font-medium">Referensi</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {inv.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="whitespace-nowrap py-1.5 pr-4">
                            {formatDate(p.paidAt)}
                          </td>
                          <td className="whitespace-nowrap py-1.5 pr-4 text-right">
                            {formatIDR(p.amount)}
                          </td>
                          <td className="py-1.5 pr-4">{p.method ?? "—"}</td>
                          <td className="py-1.5 pr-4">{p.reference ?? "—"}</td>
                          <td className="py-1.5 text-right">
                            {isAdmin && (
                              <button
                                aria-label="Hapus pembayaran"
                                className="text-gray-400 hover:text-red-600"
                                onClick={() =>
                                  setConfirm({
                                    title: "Hapus pembayaran?",
                                    message: `Pembayaran ${formatIDR(p.amount)} pada ${inv.invoiceNumber} akan dihapus dan sisa tagihan bertambah kembali.`,
                                    run: () =>
                                      api(`/payments/${p.id}`, {
                                        method: "DELETE",
                                      }),
                                  })
                                }
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {issuing && mou && (
        <InvoiceFormModal
          projectId={projectId}
          mou={mou}
          invoice={null}
          onClose={() => setIssuing(false)}
          onSaved={done}
        />
      )}
      {editing && mou && (
        <InvoiceFormModal
          projectId={projectId}
          mou={mou}
          invoice={editing}
          onClose={() => setEditing(null)}
          onSaved={done}
        />
      )}
      {paying && (
        <PaymentModal
          invoice={paying}
          onClose={() => setPaying(null)}
          onSaved={done}
        />
      )}
      {fakturFor && (
        <FakturModal
          invoice={fakturFor}
          onClose={() => setFakturFor(null)}
          onSaved={done}
        />
      )}
      {voiding && (
        <VoidInvoiceModal
          invoice={voiding}
          onClose={() => setVoiding(null)}
          onDone={done}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          onClose={() => setConfirm(null)}
          onConfirm={async () => {
            await confirm.run();
            setConfirm(null);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}