import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { useFetch } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import {
  historyFieldLabels,
  mouStatusMeta,
  paymentStatusMeta,
  projectStatusMeta,
  quotationStatusMeta,
  supplierCategoryLabels,
  transactionTypeLabels,
} from "../../lib/labels";
import type {
  HistoryItem,
  Project,
  ProjectStatus,
  TransactionType,
} from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { ProjectDocuments } from "../documents/ProjectDocuments";
import { ProjectFormModal } from "./ProjectFormModal";
import { ProjectActualsCard } from "./ProjectActualCard";

const MONEY_FIELDS = [
  "sellingPrice",
  "estimatedPurchaseCost",
  "estimatedAdditionalCosts",
  "quotationAmount",
  "payment",
];

function historyValue(field: string, v: string | null) {
  if (v === null || v === "") return "—";
  if (MONEY_FIELDS.includes(field)) return formatIDR(v);
  if (field === "status")
    return projectStatusMeta[v as ProjectStatus]?.label ?? v;
  if (field === "mouStatus")
    return mouStatusMeta[v as keyof typeof mouStatusMeta]?.label ?? v;
  if (field === "quotationStatus")
    return (
      quotationStatusMeta[v as keyof typeof quotationStatusMeta]?.label ?? v
    );
  if (field === "invoiceStatus") return v === "VOID" ? "Void" : "Terbit";
  if (field === "transactionType")
    return transactionTypeLabels[v as TransactionType] ?? v;
  if (field === "expectedDeliveryDate") return formatDate(v);
  return v;
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAuth().user?.role === "ADMIN";

  const project = useFetch<Project>(`/projects/${id}`);
  const history = useFetch<HistoryItem[]>(`/projects/${id}/history`);

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newStatus, setNewStatus] = useState<ProjectStatus | "">("");
  const [note, setNote] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState("");

  const p = project.data;
  if (project.loading && !p)
    return <p className="text-sm text-gray-500">Memuat...</p>;
  if (project.error || !p) {
    return (
      <div>
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {project.error || "Proyek tidak ditemukan"}
        </p>
        <Link
          to="/projects"
          className="mt-3 inline-block text-sm text-accent-700 hover:underline"
        >
          Kembali ke daftar proyek
        </Link>
      </div>
    );
  }

  const selectedStatus = newStatus || p.status;
  const meta = projectStatusMeta[p.status];
  const showFinance = p.estimatedProfit !== undefined; // hanya dikirim server untuk ADMIN

  const priceSourceLabel = {
    MOU: "dari MOU",
    QUOTATION: "dari penawaran terakhir",
    PROJECT: "dari data proyek",
  }[p.priceSource];

  async function saveStatus() {
    setStatusBusy(true);
    setStatusError("");
    try {
      await api(`/projects/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: selectedStatus, note }),
      });
      setNewStatus("");
      setNote("");
      project.reload();
      history.reload();
    } catch (e) {
      setStatusError(e instanceof Error ? e.message : "Gagal mengubah status");
    } finally {
      setStatusBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={14} /> Projects / Deals
      </Link>

      <PageHeader
        title={p.name}
        description={p.code}
        action={
          <div className="flex items-center gap-2">
            <Badge tone={meta.tone}>{meta.label}</Badge>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={14} className="mr-1.5" /> Edit
            </Button>
            {isAdmin && (
              <Button variant="danger" onClick={() => setDeleting(true)}>
                <Trash2 size={14} className="mr-1.5" /> Hapus
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title="Detail Proyek">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Info label="Tipe Transaksi">
                {transactionTypeLabels[p.transactionType]}
              </Info>
              <Info label="Estimasi Pengiriman">
                {formatDate(p.expectedDeliveryDate)}
              </Info>
              <Info label="Dibuat">{formatDate(p.createdAt)}</Info>
              <div className="sm:col-span-2">
                <Info label="Deskripsi">{p.description}</Info>
              </div>
              <div className="sm:col-span-2">
                <Info label="Catatan">{p.notes}</Info>
              </div>
            </dl>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            <Card title="Customer">
              <p className="font-medium">
                <Link
                  to={`/customers/${p.customer.id}`}
                  className="text-accent-700 hover:underline"
                >
                  {p.customer.companyName}
                </Link>
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {p.customer.contactPerson}
              </p>
              <p className="text-sm text-gray-500">
                {[p.customer.phone, p.customer.email]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </Card>
            <Card title="Supplier">
              {p.supplier ? (
                <>
                  <p className="font-medium">
                    <Link
                      to={`/suppliers/${p.supplier.id}`}
                      className="text-accent-700 hover:underline"
                    >
                      {p.supplier.companyName}
                    </Link>
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    {supplierCategoryLabels[p.supplier.category]}
                  </p>
                  <p className="text-sm text-gray-500">
                    {[
                      p.supplier.contactPerson,
                      p.supplier.phone,
                      p.supplier.email,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-500">Supplier belum dipilih.</p>
              )}
            </Card>
          </div>

          <Card title="Perhitungan Finansial (Estimasi)">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Info label={`Nilai Penjualan (${priceSourceLabel})`}>
                {formatIDR(p.effectivePrice)}
              </Info>
              {showFinance && (
                <>
                  <Info label="Estimasi Biaya Pembelian">
                    {formatIDR(p.estimatedPurchaseCost)}
                  </Info>
                  <Info label="Estimasi Biaya Tambahan">
                    {formatIDR(p.estimatedAdditionalCosts)}
                  </Info>
                  <Info label="Estimasi Laba">
                    <span className="font-semibold">
                      {formatIDR(p.estimatedProfit)}
                    </span>
                  </Info>
                  <Info label="Estimasi Margin">
                    {p.estimatedMarginPercent
                      ? `${p.estimatedMarginPercent}%`
                      : "—"}
                  </Info>
                </>
              )}
            </dl>
            <p className="mt-4 text-xs text-gray-500">
              Semua angka di sini adalah <strong>estimasi</strong>. Nilai aktual
              (invoice terbit, pembayaran diterima, pengeluaran tercatat) akan
              tampil setelah modul Finance dibangun.
            </p>
          </Card>

          <Card title="Ringkasan Pembayaran (Aktual)">
            {p.allSettled && p.status !== "COMPLETED" && (
              <p className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-800">
                Semua termin sudah ditagih dan lunas. Jika pekerjaan sudah
                selesai, ubah status proyek ke Completed.
              </p>
            )}
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Info label="Pendapatan (invoice terbit)">
                {formatIDR(p.invoicedTotal)}
              </Info>
              <Info label="Kas diterima">{formatIDR(p.cashReceived)}</Info>
              <Info label="Piutang (belum dibayar)">
                <span className="font-semibold">
                  {formatIDR(p.outstanding)}
                </span>
              </Info>
              <Info label="Status pembayaran">
                <Badge tone={paymentStatusMeta[p.paymentStatus].tone}>
                  {paymentStatusMeta[p.paymentStatus].label}
                </Badge>
              </Info>
            </dl>
            <p className="mt-4 text-xs text-gray-500">
              Pendapatan = total invoice aktif termasuk PPN. Invoice yang belum
              dibayar tidak dihitung sebagai kas. 
            </p>
          </Card>
          
          {showFinance && (
            <ProjectActualsCard
              project={p}
              onChanged={() => {
                project.reload();
              }}
            />
          )}

          <ProjectDocuments
            project={p}
            onChanged={() => {
              project.reload();
              history.reload();
            }}
          />
        </div>

        <div className="space-y-5">
          <Card title="Ubah Status">
            <div className="space-y-3">
              <Select
                aria-label="Status proyek"
                value={selectedStatus}
                onChange={(e) => setNewStatus(e.target.value as ProjectStatus)}
              >
                {Object.entries(projectStatusMeta).map(([value, m]) => (
                  <option key={value} value={value}>
                    {m.label}
                  </option>
                ))}
              </Select>
              <Input
                label="Catatan (opsional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {statusError && (
                <p className="text-sm text-red-600">{statusError}</p>
              )}
              <Button
                className="w-full"
                onClick={saveStatus}
                loading={statusBusy}
                disabled={selectedStatus === p.status}
              >
                Simpan Status
              </Button>
            </div>
          </Card>

          <Card title="Riwayat Perubahan">
            {history.loading && !history.data ? (
              <p className="text-sm text-gray-500">Memuat...</p>
            ) : (history.data ?? []).length === 0 ? (
              <p className="text-sm text-gray-500">Belum ada riwayat.</p>
            ) : (
              <ol className="space-y-3">
                {(history.data ?? []).map((h) => (
                  <li
                    key={h.id}
                    className="border-l-2 border-gray-200 pl-3 text-sm"
                  >
                    <p className="font-medium">
                      {h.field === "created"
                        ? "Proyek dibuat"
                        : (historyFieldLabels[h.field] ?? h.field)}
                    </p>
                    {h.field !== "created" && (
                      <p className="text-gray-600">
                        {historyValue(h.field, h.oldValue)} →{" "}
                        {historyValue(h.field, h.newValue)}
                      </p>
                    )}
                    {h.note && h.field !== "created" && (
                      <p className="text-gray-500">“{h.note}”</p>
                    )}
                    <p className="text-xs text-gray-400">
                      {formatDate(h.createdAt)}
                      {h.userName ? ` · ${h.userName}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      {editing && (
        <ProjectFormModal
          project={p}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            project.reload();
            history.reload();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Hapus proyek?"
          message={`Proyek ${p.code} "${p.name}" akan dihapus permanen beserta riwayatnya. Proyek yang sudah punya penawaran, MOU, invoice, atau pengeluaran tidak bisa dihapus.`}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await api(`/projects/${p.id}`, { method: "DELETE" });
            navigate("/projects");
          }}
        />
      )}
    </div>
  );
}
