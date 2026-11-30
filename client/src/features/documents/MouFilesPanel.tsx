import {  useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Download, ExternalLink, Trash2, Upload } from "lucide-react";
import { api, downloadFile, uploadFile } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Input } from "../../components/ui/Input";
import { formatDate } from "../../lib/format";
import type { Mou, MouAttachment } from "../../types/models";
import { useAuth } from "../auth/AuthContext";

const MAX = 15 * 1024 * 1024;
const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function MouFilesPanel({ mou, onChanged }: { mou: Mou; onChanged: () => void }) {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const fileInput = useRef<HTMLInputElement>(null);
  const [docNumber, setDocNumber] = useState(mou.docNumber ?? "");
  const [driveUrl, setDriveUrl] = useState(mou.driveUrl ?? "");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<MouAttachment | null>(null);

  const dirty = docNumber !== (mou.docNumber ?? "") || driveUrl !== (mou.driveUrl ?? "");

  async function save() {
    setSaving(true);
    setError("");
    setErrors({});
    try {
      await api(`/mous/${mou.id}/registry`, { method: "PATCH", body: JSON.stringify({ docNumber, driveUrl }) });
      onChanged();
    } catch (e) {
      setErrors((e as { details?: Record<string, string[]> }).details ?? {});
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return setError("Hanya file PDF, JPG, atau PNG.");
    if (file.size > MAX) return setError("Ukuran file maksimal 15 MB.");
    setUploading(true);
    try {
      await uploadFile(`/mous/${mou.id}/attachments`, file);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah file");
    } finally {
      setUploading(false);
    }
  }

  const safeDrive = mou.driveUrl && mou.driveUrl.startsWith("https://") ? mou.driveUrl : null;

  return (
    <div className="space-y-4 rounded-md border border-gray-200 p-4">
      <h3 className="text-sm font-semibold">Pencatatan Dokumen</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Nomor Dokumen (resmi)"
          placeholder="Nomor di kertas MoU"
          value={docNumber}
          onChange={(e) => setDocNumber(e.target.value)}
          error={errors.docNumber?.[0]}
        />
        <Input
          label="Link Google Drive"
          placeholder="https://drive.google.com/…"
          value={driveUrl}
          onChange={(e) => setDriveUrl(e.target.value)}
          error={errors.driveUrl?.[0]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={save} loading={saving} disabled={!dirty}>
          Simpan
        </Button>
        {safeDrive && (
          <a href={safeDrive} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-accent-700 hover:underline">
            <ExternalLink size={14} /> Buka di Google Drive
          </a>
        )}
      </div>

      <div className="border-t border-gray-100 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium">File lampiran ({mou.attachments.length})</p>
          <div>
            <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={onPick} />
            <Button variant="secondary" onClick={() => fileInput.current?.click()} loading={uploading}>
              <Upload size={14} className="mr-1" /> Unggah File
            </Button>
          </div>
        </div>
        <p className="mb-2 text-xs text-gray-500">PDF hasil scan atau file final yang sudah ditandatangani. PDF/JPG/PNG, maks. 15 MB.</p>

        {mou.attachments.length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada file.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {mou.attachments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.fileName}</p>
                  <p className="text-xs text-gray-500">
                    {kb(a.size)} · {formatDate(a.createdAt)}
                    {a.uploadedBy ? ` · ${a.uploadedBy}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-3">
                  <button
                    aria-label="Unduh"
                    className="text-gray-500 hover:text-gray-900"
                    onClick={() => downloadFile(`/attachments/${a.id}/download`, a.fileName).catch((e) => setError(e instanceof Error ? e.message : "Gagal mengunduh"))}
                  >
                    <Download size={16} />
                  </button>
                  {isAdmin && (
                    <button aria-label="Hapus" className="text-gray-500 hover:text-red-600" onClick={() => setDeleting(a)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {deleting && (
        <ConfirmDialog
          title="Hapus file?"
          message={`File "${deleting.fileName}" akan dihapus permanen dari server.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api(`/attachments/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}