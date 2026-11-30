import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { api, downloadFile } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Table, Td, Th } from "../../components/ui/Table";
import { formatDate, formatIDR, todayInput } from "../../lib/format";
import { mouStatusMeta } from "../../lib/labels";
import type { Mou, MouStatus, Project, Quotation } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { MouFormModal } from "./MouFormModal";
import { TermsEditorModal } from "./TermsEditorModal";
import { MouFilesPanel } from "./MouFilesPanel";

type Props = {
  project: Project;
  mou: Mou | null;
  quotations: Quotation[];
  loading: boolean;
  error: string;
  onChanged: () => void;
};

const statusCopy: Record<
  MouStatus,
  { title: string; message: string; confirm: string }
> = {
  REVIEW: {
    title: "Kirim ke Review?",
    message: "Status MOU menjadi Review (dokumen sedang ditinjau).",
    confirm: "Kirim ke Review",
  },
  SIGNED: {
    title: "Tandatangani MOU?",
    message:
      "Status proyek akan otomatis menjadi Won dan penawaran terkait menjadi Diterima.",
    confirm: "Tandatangani",
  },
  CANCELLED: {
    title: "Batalkan MOU?",
    message:
      "MOU yang dibatalkan tidak bisa dipakai untuk invoice. Anda masih bisa membukanya kembali sebagai draft.",
    confirm: "Batalkan MOU",
  },
  DRAFT: {
    title: "Kembalikan ke Draft?",
    message: "MOU akan kembali menjadi draft.",
    confirm: "Kembalikan",
  },
};

function MouStatusModal({
  mou,
  target,
  onClose,
  onDone,
}: {
  mou: Mou;
  target: MouStatus;
  onClose: () => void;
  onDone: () => void;
}) {
  const copy = statusCopy[target];
  const [signedDate, setSignedDate] = useState(todayInput());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setLoading(true);
    setError("");
    try {
      await api(`/mous/${mou.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: target,
          signedDate: target === "SIGNED" ? signedDate : null,
        }),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengubah status");
      setLoading(false);
    }
  }

  return (
    <Modal title={copy.title} onClose={onClose}>
      <p className="text-sm text-gray-700">{copy.message}</p>
      {target === "SIGNED" && (
        <div className="mt-3">
          <Input
            label="Tanggal Tanda Tangan"
            type="date"
            value={signedDate}
            onChange={(e) => setSignedDate(e.target.value)}
          />
        </div>
      )}
      {error && (
        <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button
          variant={target === "CANCELLED" ? "danger" : "primary"}
          onClick={run}
          loading={loading}
        >
          {copy.confirm}
        </Button>
      </div>
    </Modal>
  );
}

export function MouCard({
  project,
  mou,
  quotations,
  loading,
  error,
  onChanged,
}: Props) {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [formOpen, setFormOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<MouStatus | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");

  async function downloadPdf() {
    if (!mou) return;
    setPdfBusy(true);
    setPdfError("");
    try {
      await downloadFile(`/mous/${mou.id}/pdf`, `${mou.number}.pdf`);
    } catch (e) {
      setPdfError(e instanceof Error ? e.message : "Gagal mengunduh PDF");
    } finally {
      setPdfBusy(false);
    }
  }

  const missing = mou
    ? (
        [
          ["tempat penandatanganan", mou.signingPlace],
          ["nama penandatangan klien", mou.clientSignerName],
          ["jabatan penandatangan klien", mou.clientSignerTitle],
          ["tipe mesin", mou.itemType],
          ["jumlah unit", mou.itemQty],
          ["estimasi pengiriman", mou.deliveryEstimate],
          ["lokasi instalasi", mou.installationAddress],
          ["masa garansi", mou.warrantyPeriod],
          ["forum penyelesaian perselisihan", mou.disputeForum],
          ["masa berlaku MOU", mou.validityDays],
          [
            "waktu pembayaran termin",
            mou.terms.every((t) => t.timing) ? "ok" : null,
          ],
        ] as [string, unknown][]
      )
        .filter(([, v]) => !v)
        .map(([label]) => label)
    : [];

  const done = () => {
    setFormOpen(false);
    setTermsOpen(false);
    setStatusTarget(null);
    onChanged();
  };

  const hasInvoice = mou?.terms.some((t) => t.invoice) ?? false;
  const canEditTerms = mou && mou.status !== "CANCELLED" && !hasInvoice;

  return (
    <Card
      title="MOU & Termin Pembayaran"
      action={
        !mou && !loading ? (
          <Button variant="secondary" onClick={() => setFormOpen(true)}>
            <Plus size={14} className="mr-1" /> Buat MOU
          </Button>
        ) : null
      }
    >
      {error && (
        <p className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {loading && !mou && <p className="text-sm text-gray-500">Memuat...</p>}
      {!loading && !mou && !error && (
        <p className="text-sm text-gray-500">
          Belum ada MOU. Buat MOU setelah penawaran disepakati customer.
        </p>
      )}

      {mou && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm">{mou.number}</span>
              <Badge tone={mouStatusMeta[mou.status].tone}>
                {mouStatusMeta[mou.status].label}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Tombol Unduh PDF selalu tampil untuk semua status */}
              <Button
                variant="secondary"
                onClick={downloadPdf}
                loading={pdfBusy}
              >
                <Download size={14} className="mr-1" /> Unduh PDF
              </Button>

              {mou.status === "DRAFT" && (
                <Button
                  variant="secondary"
                  onClick={() => setStatusTarget("REVIEW")}
                >
                  Kirim ke Review
                </Button>
              )}

              {mou.status === "REVIEW" && (
                <Button
                  variant="secondary"
                  onClick={() => setStatusTarget("DRAFT")}
                >
                  Kembalikan ke Draft
                </Button>
              )}

              {(mou.status === "DRAFT" || mou.status === "REVIEW") && (
                <Button onClick={() => setStatusTarget("SIGNED")}>
                  Tandatangani
                </Button>
              )}

              {mou.status !== "CANCELLED" && (
                <Button
                  variant="secondary"
                  onClick={() => setStatusTarget("CANCELLED")}
                >
                  Batalkan
                </Button>
              )}

              {mou.status === "CANCELLED" && (
                <Button
                  variant="secondary"
                  onClick={() => setStatusTarget("DRAFT")}
                >
                  Buka kembali
                </Button>
              )}

              <Button variant="secondary" onClick={() => setFormOpen(true)}>
                <Pencil size={14} className="mr-1" /> Edit
              </Button>

              {isAdmin && mou.status !== "SIGNED" && (
                <Button variant="danger" onClick={() => setDeleting(true)}>
                  <Trash2 size={14} className="mr-1" /> Hapus
                </Button>
              )}
            </div>
          </div>

          {pdfError && (
            <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">
              {pdfError}
            </p>
          )}

          {missing.length > 0 && mou.status !== "CANCELLED" && (
            <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
              Belum diisi (tercetak sebagai titik-titik di PDF):{" "}
              {missing.join(", ")}.
            </p>
          )}

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Nilai MOU (sebelum PPN)">
              <span className="font-semibold">
                {formatIDR(mou.totalValue)}
              </span>
            </Info>
            <Info label="Penawaran terkait">
              {mou.quotation
                ? `${mou.quotation.number} (v${mou.quotation.version})`
                : null}
            </Info>
            <Info label="Tanggal tanda tangan">
              {mou.signedDate ? formatDate(mou.signedDate) : null}
            </Info>
            <div className="sm:col-span-2 lg:col-span-3">
              <Info label="Catatan">{mou.notes}</Info>
            </div>
          </dl>

          <MouFilesPanel key={mou.id} mou={mou} onChanged={onChanged} />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Termin Pembayaran ({mou.terms.length}x)
              </h3>
              <Button
                variant="secondary"
                onClick={() => setTermsOpen(true)}
                disabled={!canEditTerms}
              >
                {mou.terms.length === 0 ? "Atur Termin" : "Ubah Termin"}
              </Button>
            </div>

            {hasInvoice && (
              <p className="mb-2 text-xs text-gray-500">
                Termin terkunci karena sudah ada invoice.
              </p>
            )}

            {mou.terms.length === 0 && mou.status === "DRAFT" && (
              <p className="mb-2 rounded-md bg-amber-50 p-2 text-sm text-amber-800">
                Belum ada termin. Atur termin sebelum MOU ditandatangani.
              </p>
            )}

            {mou.terms.length > 0 && !mou.termsBalanced && (
              <p className="mb-2 rounded-md bg-amber-50 p-2 text-sm text-amber-800">
                Total termin ({formatIDR(mou.termsTotal)}) tidak sama dengan
                nilai MOU. Perbarui termin.
              </p>
            )}

            {mou.terms.length > 0 && (
              <Table>
                <thead>
                  <tr>
                    <Th>#</Th>
                    <Th>Termin</Th>
                    <Th className="text-right">%</Th>
                    <Th className="text-right">Nilai (sebelum PPN)</Th>
                    <Th>Rencana Jatuh Tempo</Th>
                    <Th>Waktu Pembayaran</Th>
                    <Th>Invoice</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {mou.terms.map((t) => (
                    <tr key={t.id}>
                      <Td>{t.sequence}</Td>
                      <Td>{t.name}</Td>
                      <Td className="text-right">
                        {t.percentage ? `${Number(t.percentage)}%` : "—"}
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        {formatIDR(t.amount)}
                      </Td>
                      <Td className="whitespace-nowrap">
                        {formatDate(t.plannedDueDate)}
                      </Td>
                      <Td>{t.timing ?? "—"}</Td>
                      <Td>
                        {t.invoice ? (
                          <span className="font-mono text-xs">
                            {t.invoice.invoiceNumber}
                          </span>
                        ) : (
                          <span className="text-gray-400">Belum ditagih</span>
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>
        </div>
      )}

      {formOpen && (
        <MouFormModal
          project={project}
          mou={mou}
          quotations={quotations}
          onClose={() => setFormOpen(false)}
          onSaved={done}
        />
      )}

      {termsOpen && mou && (
        <TermsEditorModal
          mou={mou}
          onClose={() => setTermsOpen(false)}
          onSaved={done}
        />
      )}

      {statusTarget && mou && (
        <MouStatusModal
          mou={mou}
          target={statusTarget}
          onClose={() => setStatusTarget(null)}
          onDone={done}
        />
      )}

      {deleting && mou && (
        <ConfirmDialog
          title="Hapus MOU?"
          message={`MOU ${mou.number} beserta termin pembayarannya akan dihapus permanen.`}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await api(`/mous/${mou.id}`, { method: "DELETE" });
            setDeleting(false);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}