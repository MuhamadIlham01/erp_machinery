import {  useState } from "react";
import type { FormEvent } from "react"
import { Trash2 } from "lucide-react";
import { api, ApiError } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { MoneyInput } from "../../components/ui/MoneyInput";
import { formatDate, formatIDR, plainNumber, todayInput } from "../../lib/format";
import { paymentStatusMeta } from "../../lib/labels";
import { fromCents, toCents } from "../../lib/money";
import type { Expense } from "../../types/models";

type Props = { expense: Expense; onClose: () => void; onChanged: () => void };

export function ExpensePaymentModal({ expense, onClose, onChanged }: Props) {
  const [form, setForm] = useState({
    amount: plainNumber(expense.outstanding),
    paidAt: todayInput(),
    method: "Transfer Bank",
    reference: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  const cents = toCents(form.amount || "0");
  const tooMuch = cents > toCents(expense.outstanding);
  const ps = paymentStatusMeta[expense.paymentStatus];
  const settled = toCents(expense.outstanding) === 0n;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      await api(`/expenses/${expense.id}/payments`, { method: "POST", body: JSON.stringify(form) });
      onChanged();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.details) setFieldErrors(err.details);
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
      setLoading(false);
    }
  }

  async function removePayment(id: string) {
    setError("");
    try {
      await api(`/expense-payments/${id}`, { method: "DELETE" });
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus");
    }
  }

  return (
    <Modal title={`Pembayaran · ${expense.name}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 rounded-md bg-gray-50 p-3 text-sm">
          <div>
            <p className="text-xs text-gray-500">Total</p>
            {formatIDR(expense.amount)}
          </div>
          <div>
            <p className="text-xs text-gray-500">Terbayar</p>
            {formatIDR(expense.amountPaid)}
          </div>
          <div>
            <p className="text-xs text-gray-500">Sisa</p>
            <span className="font-semibold">{formatIDR(expense.outstanding)}</span>
          </div>
        </div>
        <Badge tone={ps.tone}>{ps.label}</Badge>

        {expense.payments.length > 0 && (
          <table className="min-w-full text-xs">
            <tbody className="divide-y divide-gray-100">
              {expense.payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-1.5 pr-3">{formatDate(p.paidAt)}</td>
                  <td className="py-1.5 pr-3 text-right">{formatIDR(p.amount)}</td>
                  <td className="py-1.5 pr-3">{[p.method, p.reference].filter(Boolean).join(" · ")}</td>
                  <td className="py-1.5 text-right">
                    <button aria-label="Hapus pembayaran" className="text-gray-400 hover:text-red-600" onClick={() => removePayment(p.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!settled && (
          <form onSubmit={submit} className="space-y-3 border-t border-gray-100 pt-4">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={() => setForm((f) => ({ ...f, amount: fromCents((toCents(expense.amount) * 50n) / 100n) }))}>
                50% dari total
              </Button>
              <Button type="button" variant="secondary" onClick={() => setForm((f) => ({ ...f, amount: plainNumber(expense.outstanding) }))}>
                Lunasi sisa
              </Button>
            </div>
            <MoneyInput
              label="Jumlah Dibayar (IDR) *"
              value={form.amount}
              onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
              error={tooMuch ? "Melebihi sisa" : fieldErrors.amount?.[0]}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Tanggal Bayar *" type="date" value={form.paidAt} onChange={(e) => setForm((f) => ({ ...f, paidAt: e.target.value }))} error={fieldErrors.paidAt?.[0]} />
              <Input label="Metode" value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))} />
            </div>
            <Input label="Referensi" value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} />
            {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Tutup
              </Button>
              <Button type="submit" loading={loading} disabled={cents <= 0n || tooMuch}>
                Simpan Pembayaran
              </Button>
            </div>
          </form>
        )}
        {settled && error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      </div>
    </Modal>
  );
}