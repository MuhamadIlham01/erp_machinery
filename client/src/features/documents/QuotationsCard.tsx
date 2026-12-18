import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { api, downloadFile } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { formatDate, formatIDR } from "../../lib/format";
import { entries, quotationStatusMeta } from "../../lib/labels";
import type { Project, Quotation, QuotationStatus } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { QuotationFormModal } from "./QuotationFormModal";

type Props = {
  project: Project;
  quotations: Quotation[];
  loading: boolean;
  error: string;
  locked: boolean; // true jika MOU sudah ditandatangani
  onChanged: () => void;
};

const statusOptions = entries(
  Object.fromEntries(
    Object.entries(quotationStatusMeta).map(([k, v]) => [k, v.label]),
  ) as Record<QuotationStatus, string>,
);

export function QuotationsCard({
  project,
  quotations,
  loading,
  error,
  locked,
  onChanged,
}: Props) {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [form, setForm] = useState<Quotation | "new" | null>(null);
  const [deleting, setDeleting] = useState<Quotation | null>(null);
  const [actionError, setActionError] = useState("");

  async function changeStatus(q: Quotation, status: QuotationStatus) {
    setActionError("");
    try {
      await api(`/quotations/${q.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      onChanged();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal mengubah status");
    }
  }

  return (
    <Card
      title="Penawaran"
      action={
        <Button
          variant="secondary"
          onClick={() => setForm("new")}
          disabled={locked}
        >
          <Plus size={14} className="mr-1" /> Buat Penawaran
        </Button>
      }
    >
      {(error || actionError) && (
        <p className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error || actionError}
        </p>
      )}
      {locked && (
        <p className="mb-3 text-xs text-gray-500">
          MOU sudah ditandatangani, penawaran baru tidak bisa dibuat.
        </p>
      )}
      <Table>
        <thead>
          <tr>
            <Th>No.</Th>
            <Th>Tanggal</Th>
            <Th>Berlaku s.d.</Th>
            <Th className="text-right">Nilai</Th>
            <Th>Status</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={quotations.length === 0}
          cols={6}
          emptyTitle="Belum ada penawaran"
          emptyHint="Klik Buat Penawaran untuk membuat versi pertama."
        >
          {quotations.map((q) => {
            const editable =
              (q.status === "DRAFT" || q.status === "SENT") && !q.mou;
            return (
              <tr key={q.id}>
                <Td className="whitespace-nowrap">
                  <div className="font-mono text-xs">{q.number}</div>
                  <div className="text-xs text-gray-500">
                    v{q.version}
                    {q.mou ? ` · dipakai ${q.mou.number}` : ""}
                  </div>
                </Td>
                <Td className="whitespace-nowrap">
                  {formatDate(q.quotationDate)}
                </Td>
                <Td className="whitespace-nowrap">
                  {formatDate(q.validUntil)}
                </Td>
                <Td className="whitespace-nowrap text-right">
                  {formatIDR(q.amount)}
                </Td>
                <Td>
                  {q.mou ? (
                    <Badge tone={quotationStatusMeta[q.status].tone}>
                      {quotationStatusMeta[q.status].label}
                    </Badge>
                  ) : (
                    <Select
                      aria-label={`Status ${q.number}`}
                      className="py-1 text-xs"
                      value={q.status}
                      onChange={(e) =>
                        changeStatus(q, e.target.value as QuotationStatus)
                      }
                    >
                      {statusOptions.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  )}
                </Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() =>
                        downloadFile(
                          `/quotations/${q.id}/pdf`,
                          `${q.number}.pdf`,
                        ).catch((e) =>
                          setActionError(
                            e instanceof Error
                              ? e.message
                              : "Gagal mengunduh PDF",
                          ),
                        )
                      }
                      aria-label="Unduh PDF"
                      className="text-gray-500 hover:text-gray-900"
                    >
                      <Download size={16} />
                    </button>
                    {editable && (
                      <button
                        onClick={() => setForm(q)}
                        aria-label="Edit"
                        className="text-gray-500 hover:text-gray-900"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                    {isAdmin && !q.mou && (
                      <button
                        onClick={() => setDeleting(q)}
                        aria-label="Hapus"
                        className="text-gray-500 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </TableBody>
      </Table>

      {form && (
        <QuotationFormModal
          projectId={project.id}
          quotation={form === "new" ? null : form}
          defaultAmount={quotations[0]?.amount ?? project.sellingPrice}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            onChanged();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus penawaran?"
          message={`Penawaran ${deleting.number} (v${deleting.version}) akan dihapus permanen.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api(`/quotations/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}