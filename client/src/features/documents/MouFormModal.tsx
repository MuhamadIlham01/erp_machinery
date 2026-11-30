import { useState } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { MoneyInput } from "../../components/ui/MoneyInput";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { formatIDR, plainNumber } from "../../lib/format";
import type { Mou, Project, Quotation } from "../../types/models";

type Props = {
  project: Project;
  mou: Mou | null;
  quotations: Quotation[];
  onClose: () => void;
  onSaved: () => void;
};

const defaultSpecs = ["Tipe Mesin", "Dimensi Area Kerja", "Daya / Power", "Kontroler", "Kecepatan Spindle", "Aksesoris Tambahan", "Negara Asal / Merek"];

export function MouFormModal({ project, mou, quotations, onClose, onSaved }: Props) {
  const draft = !mou || mou.status === "DRAFT";
  const [form, setForm] = useState({
    quotationId: mou?.quotationId ?? "",
    totalValue: plainNumber(mou?.totalValue ?? quotations.find((q) => q.status !== "REJECTED")?.amount ?? project.effectivePrice),
    notes: mou?.notes ?? "",
    subject: mou?.subject ?? "MESIN CNC",
    signingPlace: mou?.signingPlace ?? "",
    clientSignerName: mou?.clientSignerName ?? project.customer.contactPerson,
    clientSignerTitle: mou?.clientSignerTitle ?? "",
    itemType: mou?.itemType ?? "",
    itemQty: mou?.itemQty ?? "",
    deliveryEstimate: mou?.deliveryEstimate ?? "",
    installationAddress: mou?.installationAddress ?? "",
    warrantyPeriod: mou?.warrantyPeriod ?? "",
    disputeForum: mou?.disputeForum ?? "",
    validityDays: mou?.validityDays ? String(mou.validityDays) : "",
  });
  const [specs, setSpecs] = useState<{ item: string; value: string }[]>(
    mou && mou.specs.length > 0
      ? mou.specs.map((s) => ({ item: s.item, value: s.value ?? "" }))
      : defaultSpecs.map((item) => ({ item, value: "" })),
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const available = quotations.filter((q) => q.status !== "REJECTED" && (!q.mou || q.mou.id === mou?.id));

  function pickQuotation(id: string) {
    const q = available.find((x) => x.id === id);
    setForm((f) => ({ ...f, quotationId: id, totalValue: q ? plainNumber(q.amount) : f.totalValue }));
  }
  const updateSpec = (i: number, patch: Partial<{ item: string; value: string }>) =>
    setSpecs((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      await api(mou ? `/mous/${mou.id}` : `/projects/${project.id}/mou`, {
        method: mou ? "PUT" : "POST",
        body: JSON.stringify({ ...form, specs: specs.filter((s) => s.item.trim()) }),
      });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(err.details);
        setFormError("Periksa kembali isian yang ditandai.");
      } else {
        setFormError(err instanceof Error ? err.message : "Gagal menyimpan");
      }
      setLoading(false);
    }
  }

  return (
    <Modal title={mou ? `Edit ${mou.number}` : "MOU Baru"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <Select
          label="Berdasarkan Penawaran"
          value={form.quotationId}
          onChange={(e) => pickQuotation(e.target.value)}
          disabled={!draft}
          error={errors.quotationId?.[0]}
        >
          <option value="">Tanpa penawaran</option>
          {available.map((q) => (
            <option key={q.id} value={q.id}>
              {q.number} (v{q.version}) · {formatIDR(q.amount)}
            </option>
          ))}
        </Select>

        {draft ? (
          <>
            <MoneyInput
              label="Nilai MOU (IDR, sebelum PPN) *"
              value={form.totalValue}
              onChange={(v) => setForm((f) => ({ ...f, totalValue: v }))}
              error={errors.totalValue?.[0]}
            />
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Data untuk dokumen MOU (PDF)</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Judul Pengadaan *" value={form.subject} onChange={set("subject")} error={errors.subject?.[0]} />
              <Input label="Tempat Penandatanganan" placeholder="mis. Bekasi" value={form.signingPlace} onChange={set("signingPlace")} error={errors.signingPlace?.[0]} />
              <Input label="Nama Penandatangan Klien" value={form.clientSignerName} onChange={set("clientSignerName")} error={errors.clientSignerName?.[0]} />
              <Input label="Jabatan Penandatangan Klien" value={form.clientSignerTitle} onChange={set("clientSignerTitle")} error={errors.clientSignerTitle?.[0]} />
              <Input label="Tipe Mesin" value={form.itemType} onChange={set("itemType")} error={errors.itemType?.[0]} />
              <Input label="Jumlah Unit" placeholder="mis. 1 (satu) unit" value={form.itemQty} onChange={set("itemQty")} error={errors.itemQty?.[0]} />
              <Input label="Estimasi Pengiriman" placeholder="mis. 8 minggu kerja setelah DP diterima" value={form.deliveryEstimate} onChange={set("deliveryEstimate")} error={errors.deliveryEstimate?.[0]} />
              <Input label="Masa Garansi" placeholder="mis. 12 bulan sejak serah terima" value={form.warrantyPeriod} onChange={set("warrantyPeriod")} error={errors.warrantyPeriod?.[0]} />
              <Input label="Penyelesaian Perselisihan" placeholder="Pengadilan Negeri … / BANI" value={form.disputeForum} onChange={set("disputeForum")} error={errors.disputeForum?.[0]} />
              <Input label="Masa Berlaku MOU (hari kalender)" inputMode="numeric" value={form.validityDays} onChange={(e) => setForm((f) => ({ ...f, validityDays: e.target.value.replace(/\D/g, "") }))} error={errors.validityDays?.[0]} />
            </div>
            <Textarea label="Lokasi Instalasi" value={form.installationAddress} onChange={set("installationAddress")} error={errors.installationAddress?.[0]} />

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Lampiran 1: Spesifikasi Teknis</p>
              {specs.map((s, i) => (
                <div key={i} className="grid grid-cols-[1fr_1.5fr_32px] gap-2">
                  <input aria-label={`Item ${i + 1}`} className="rounded-md border border-gray-300 px-3 py-2 text-sm" value={s.item} onChange={(e) => updateSpec(i, { item: e.target.value })} />
                  <input aria-label={`Keterangan ${i + 1}`} className="rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Keterangan" value={s.value} onChange={(e) => updateSpec(i, { value: e.target.value })} />
                  <button type="button" aria-label="Hapus baris" className="text-gray-500 hover:text-red-600" onClick={() => setSpecs((rs) => rs.filter((_, idx) => idx !== i))}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <Button type="button" variant="secondary" onClick={() => setSpecs((rs) => [...rs, { item: "", value: "" }])}>
                <Plus size={14} className="mr-1" /> Tambah Baris
              </Button>
            </div>
          </>
        ) : (
          <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-500">
            MOU berstatus {mou?.status === "SIGNED" ? "ditandatangani" : "dibatalkan"}: hanya catatan yang bisa diubah.
          </p>
        )}

        <Textarea label="Catatan internal" value={form.notes} onChange={set("notes")} error={errors.notes?.[0]} />
        {formError && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{formError}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={loading}>
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}