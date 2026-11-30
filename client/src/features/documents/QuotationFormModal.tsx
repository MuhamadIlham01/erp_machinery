import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { MoneyInput } from "../../components/ui/MoneyInput";
import { Textarea } from "../../components/ui/Textarea";
import { plainNumber, todayInput, toDateInput } from "../../lib/format";
import type { Quotation } from "../../types/models";

type Props = {
  projectId: string;
  quotation: Quotation | null;
  defaultAmount: string;
  onClose: () => void;
  onSaved: () => void;
};

export function QuotationFormModal({
  projectId,
  quotation,
  defaultAmount,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState({
    quotationDate: quotation
      ? toDateInput(quotation.quotationDate)
      : todayInput(),
    validUntil: toDateInput(quotation?.validUntil),
    amount: plainNumber(quotation?.amount ?? defaultAmount),
    notes: quotation?.notes ?? "",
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
      await api(
        quotation
          ? `/quotations/${quotation.id}`
          : `/projects/${projectId}/quotations`,
        {
          method: quotation ? "PUT" : "POST",
          body: JSON.stringify(form),
        },
      );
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
      title={
        quotation
          ? `Edit ${quotation.number} (v${quotation.version})`
          : "Penawaran Baru"
      }
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Tanggal Penawaran *"
            type="date"
            value={form.quotationDate}
            onChange={set("quotationDate")}
            error={errors.quotationDate?.[0]}
          />
          <Input
            label="Berlaku Sampai"
            type="date"
            value={form.validUntil}
            onChange={set("validUntil")}
            error={errors.validUntil?.[0]}
          />
        </div>
        <MoneyInput
          label="Nilai Penawaran (IDR, sebelum PPN) *"
          value={form.amount}
          onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
          error={errors.amount?.[0]}
        />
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
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
