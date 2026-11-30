import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { MoneyInput } from "../../components/ui/MoneyInput";
import { Textarea } from "../../components/ui/Textarea";
import { formatIDR, plainNumber, todayInput } from "../../lib/format";
import { toCents } from "../../lib/money";
import type { Invoice } from "../../types/models";

type Props = { invoice: Invoice; onClose: () => void; onSaved: () => void };

export function PaymentModal({ invoice, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    amount: plainNumber(invoice.outstanding),
    paidAt: todayInput(),
    method: "Transfer Bank",
    reference: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const cents = toCents(form.amount || "0");
  const tooMuch = cents > toCents(invoice.outstanding);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      await api(`/invoices/${invoice.id}/payments`, {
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
    <Modal
      title={`Catat Pembayaran · ${invoice.invoiceNumber}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-md bg-gray-50 p-3 text-sm">
          <div>
            <p className="text-xs text-gray-500">Total</p>
            {formatIDR(invoice.total)}
          </div>
          <div>
            <p className="text-xs text-gray-500">Terbayar</p>
            {formatIDR(invoice.amountPaid)}
          </div>
          <div>
            <p className="text-xs text-gray-500">Sisa</p>
            <span className="font-semibold">
              {formatIDR(invoice.outstanding)}
            </span>
          </div>
        </div>

        <MoneyInput
          label="Jumlah Dibayar (IDR) *"
          value={form.amount}
          onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
          error={tooMuch ? "Melebihi sisa tagihan" : errors.amount?.[0]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Tanggal Bayar *"
            type="date"
            value={form.paidAt}
            onChange={set("paidAt")}
            error={errors.paidAt?.[0]}
          />
          <Input
            label="Metode"
            list="pay-methods"
            value={form.method}
            onChange={set("method")}
            error={errors.method?.[0]}
          />
          <datalist id="pay-methods">
            <option value="Transfer Bank" />
            <option value="Giro" />
            <option value="Tunai" />
          </datalist>
        </div>
        <Input
          label="Referensi (no. transfer / bukti)"
          value={form.reference}
          onChange={set("reference")}
          error={errors.reference?.[0]}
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
          <Button
            type="submit"
            loading={loading}
            disabled={cents <= 0n || tooMuch}
          >
            Simpan Pembayaran
          </Button>
        </div>
      </form>
    </Modal>
  );
}
