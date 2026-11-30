import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Textarea } from "../../components/ui/Textarea";
import { formatIDR, toDateInput } from "../../lib/format";
import type { Invoice } from "../../types/models";

type Props = { invoice: Invoice; onClose: () => void; onSaved: () => void };

export function FakturModal({ invoice, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    fakturNumber: "",
    fakturDate: toDateInput(invoice.invoiceDate),
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      await api(`/invoices/${invoice.id}/faktur`, {
        method: "POST",
        body: JSON.stringify(form),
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
    <Modal title={`Faktur Pajak · ${invoice.invoiceNumber}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Nomor Seri Faktur Pajak *"
          placeholder="Salin dari e-Faktur / DJP"
          value={form.fakturNumber}
          onChange={set("fakturNumber")}
          error={errors.fakturNumber?.[0]}
        />
        <Input
          label="Tanggal Faktur *"
          type="date"
          value={form.fakturDate}
          onChange={set("fakturDate")}
          error={errors.fakturDate?.[0]}
        />
        <div className="space-y-1 rounded-md bg-gray-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">DPP</span>
            <span>{formatIDR(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">
              PPN {Number(invoice.ppnRate)}%
            </span>
            <span>{formatIDR(invoice.ppnAmount)}</span>
          </div>
          <p className="pt-1 text-xs text-gray-500">
            DPP dan PPN diambil dari invoice. Aplikasi ini hanya mencatat, tidak
            terhubung ke e-Faktur DJP.
          </p>
        </div>
        <Textarea
          label="Catatan"
          value={form.notes}
          onChange={set("notes")}
          error={errors.notes?.[0]}
        />
        {formError && (
          <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">
            {formError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={loading}>
            Simpan Faktur
          </Button>
        </div>
      </form>
    </Modal>
  );
}
