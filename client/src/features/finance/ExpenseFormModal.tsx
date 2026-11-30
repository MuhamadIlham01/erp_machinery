import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { MoneyInput } from "../../components/ui/MoneyInput";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { useFetch } from "../../hooks/useFetch";
import { plainNumber, todayInput, toDateInput } from "../../lib/format";
import { entries, expenseCategoryLabels } from "../../lib/labels";
import type { Expense, Option, ProjectOption } from "../../types/models";

type Props = {
  expense: Expense | null;
  fixedProjectId?: string; // dipakai saat dibuka dari halaman detail proyek
  onClose: () => void;
  onSaved: () => void;
};

export function ExpenseFormModal({ expense, fixedProjectId, onClose, onSaved }: Props) {
  const projects = useFetch<ProjectOption[]>("/projects/options");
  const suppliers = useFetch<Option[]>("/suppliers/options");
  const [form, setForm] = useState({
    name: expense?.name ?? "",
    category: expense?.category ?? (fixedProjectId ? "MACHINE_PURCHASE" : "OPERATIONAL"),
    projectId: expense?.projectId ?? fixedProjectId ?? "",
    supplierId: expense?.supplierId ?? "",
    amount: plainNumber(expense?.amount),
    transactionDate: expense ? toDateInput(expense.transactionDate) : todayInput(),
    notes: expense?.notes ?? "",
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
      await api(expense ? `/expenses/${expense.id}` : "/expenses", {
        method: expense ? "PUT" : "POST",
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
    <Modal title={expense ? "Edit Pengeluaran" : "Catat Pengeluaran"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Nama Pengeluaran *" value={form.name} onChange={set("name")} error={errors.name?.[0]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Kategori *" value={form.category} onChange={set("category")} error={errors.category?.[0]}>
            {entries(expenseCategoryLabels).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          <Input label="Tanggal Transaksi *" type="date" value={form.transactionDate} onChange={set("transactionDate")} error={errors.transactionDate?.[0]} />
          <Select
            label="Proyek (kosong = operasional)"
            value={form.projectId}
            onChange={set("projectId")}
            disabled={!!fixedProjectId}
            error={errors.projectId?.[0]}
          >
            <option value="">Tanpa proyek (operasional)</option>
            {(projects.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </Select>
          <Select label="Supplier (opsional)" value={form.supplierId} onChange={set("supplierId")} error={errors.supplierId?.[0]}>
            <option value="">Tanpa supplier</option>
            {(suppliers.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName}
              </option>
            ))}
          </Select>
        </div>
        <MoneyInput label="Jumlah (IDR) *" value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} error={errors.amount?.[0]} />
        <Textarea label="Catatan" value={form.notes} onChange={set("notes")} error={errors.notes?.[0]} />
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