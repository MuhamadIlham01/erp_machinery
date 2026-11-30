import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import {
  addDaysInput,
  formatIDR,
  toDateInput,
  todayInput,
} from "../../lib/format";
import { calcPpn } from "../../lib/money";
import { useAppSettings } from "../settings/AppSettingsContext";
import type { Invoice, Mou, PaymentTerm } from "../../types/models";

type Props = {
  projectId: string;
  mou: Mou;
  invoice: Invoice | null;
  onClose: () => void;
  onSaved: () => void;
};

const defaultDue = (
  term: PaymentTerm | undefined,
  invoiceDate: string,
  days: number,
) =>
  term?.plannedDueDate
    ? toDateInput(term.plannedDueDate)
    : addDaysInput(invoiceDate, days);

export function InvoiceFormModal({
  projectId,
  mou,
  invoice,
  onClose,
  onSaved,
}: Props) {
  const settings = useAppSettings().settings;
  const dueDays = settings?.defaultDueDays ?? 14;
  const terms = mou.terms.filter(
    (t) => !t.invoice || t.invoice.status === "VOID",
  );
  const today = todayInput();
  const [form, setForm] = useState({
    paymentTermId: terms[0]?.id ?? "",
    invoiceDate: invoice ? toDateInput(invoice.invoiceDate) : today,
    dueDate: invoice
      ? toDateInput(invoice.dueDate)
      : defaultDue(terms[0], today, dueDays),
    ppnRate: invoice ? invoice.ppnRate : (settings?.defaultPpnRate ?? "12"),
    notes: invoice?.notes ?? "",
  });
  const [dueTouched, setDueTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const term = terms.find((t) => t.id === form.paymentTermId);
  const subtotal = invoice ? invoice.subtotal : (term?.amount ?? "0");
  const preview = invoice
    ? { ppn: invoice.ppnAmount, total: invoice.total }
    : calcPpn(subtotal, form.ppnRate);

  function pickTerm(id: string) {
    const t = terms.find((x) => x.id === id);
    setForm((f) => ({
      ...f,
      paymentTermId: id,
      dueDate: dueTouched ? f.dueDate : defaultDue(t, f.invoiceDate, dueDays),
    }));
  }
  function pickDate(v: string) {
    setForm((f) => ({
      ...f,
      invoiceDate: v,
      dueDate: dueTouched ? f.dueDate : defaultDue(term, v, dueDays),
    }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      if (invoice) {
        await api(`/invoices/${invoice.id}`, {
          method: "PUT",
          body: JSON.stringify({ dueDate: form.dueDate, notes: form.notes }),
        });
      } else {
        await api(`/projects/${projectId}/invoices`, {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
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
    <Modal
      title={invoice ? `Edit ${invoice.invoiceNumber}` : "Terbitkan Invoice"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {invoice ? (
          <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-500">
            Hanya jatuh tempo dan catatan yang bisa diubah. Jika nilai atau
            tarif PPN salah, minta Admin untuk void lalu terbitkan ulang.
          </p>
        ) : (
          <Select
            label="Termin yang ditagih *"
            value={form.paymentTermId}
            onChange={(e) => pickTerm(e.target.value)}
            error={errors.paymentTermId?.[0]}
          >
            {terms.map((t) => (
              <option key={t.id} value={t.id}>
                Termin {t.sequence} · {t.name} · {formatIDR(t.amount)}
              </option>
            ))}
          </Select>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Tanggal Invoice *"
            type="date"
            value={form.invoiceDate}
            disabled={!!invoice}
            onChange={(e) => pickDate(e.target.value)}
            error={errors.invoiceDate?.[0]}
          />
          <Input
            label="Jatuh Tempo *"
            type="date"
            value={form.dueDate}
            onChange={(e) => {
              setDueTouched(true);
              setForm((f) => ({ ...f, dueDate: e.target.value }));
            }}
            error={errors.dueDate?.[0]}
          />
        </div>

        {!invoice && (
          <Input
            label="Tarif PPN (%)"
            inputMode="decimal"
            value={form.ppnRate}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                ppnRate: e.target.value.replace(/[^\d.]/g, ""),
              }))
            }
            error={errors.ppnRate?.[0]}
          />
        )}

        <div className="space-y-1 rounded-md bg-gray-50 p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">DPP (nilai termin)</span>
            <span>{formatIDR(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">
              PPN {Number(form.ppnRate || 0)}%
            </span>
            <span>{formatIDR(preview.ppn)}</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 pt-1 font-semibold">
            <span>Total tagihan</span>
            <span>{formatIDR(preview.total)}</span>
          </div>
        </div>

        <Textarea
          label="Catatan"
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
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
          <Button type="submit" loading={loading} disabled={!invoice && !term}>
            {invoice ? "Simpan" : "Terbitkan"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}