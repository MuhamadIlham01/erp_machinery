import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { api, qs } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Input } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch, useList } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import { entries, expenseCategoryLabels, paymentStatusMeta } from "../../lib/labels";
import type { Expense, Option, ProjectOption } from "../../types/models";
import { ExpenseFormModal } from "./ExpenseFormModal";
import { ExpensePaymentModal } from "./ExpensePaymentModal";

export function ExpensesTab({ onChanged }: { onChanged: () => void }) {
  const [f, setF] = useState({ search: "", category: "", supplierId: "", projectId: "", paymentStatus: "", dateFrom: "", dateTo: "" });
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<Expense | "new" | null>(null);
  const [paying, setPaying] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const debounced = useDebounce(f.search);

  const suppliers = useFetch<Option[]>("/suppliers/options");
  const projects = useFetch<ProjectOption[]>("/projects/options");
  const { items, meta, loading, error, reload } = useList<Expense>(
    `/expenses${qs({ ...f, search: debounced, page, pageSize: 10 })}`,
  );
  const changed = () => {
    reload();
    onChanged();
  };
  const filtered = Object.values({ ...f, search: debounced }).some(Boolean);
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setPage(1);
  };

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-3">
          <SearchInput value={f.search} onChange={(v) => { setF((x) => ({ ...x, search: v })); setPage(1); }} placeholder="Cari nama pengeluaran..." />
        </div>
        <Button onClick={() => setForm("new")}>
          <Plus size={16} className="mr-1.5" /> Catat Pengeluaran
        </Button>
        <Select aria-label="Kategori" value={f.category} onChange={on("category")}>
          <option value="">Semua kategori</option>
          {entries(expenseCategoryLabels).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
        </Select>
        <Select aria-label="Supplier" value={f.supplierId} onChange={on("supplierId")}>
          <option value="">Semua supplier</option>
          {(suppliers.data ?? []).map((s) => (<option key={s.id} value={s.id}>{s.companyName}</option>))}
        </Select>
        <Select aria-label="Proyek" value={f.projectId} onChange={on("projectId")}>
          <option value="">Semua proyek</option>
          {(projects.data ?? []).map((p) => (<option key={p.id} value={p.id}>{p.code} · {p.name}</option>))}
        </Select>
        <Select aria-label="Status bayar" value={f.paymentStatus} onChange={on("paymentStatus")}>
          <option value="">Semua status bayar</option>
          {Object.entries(paymentStatusMeta).map(([v, m]) => (<option key={v} value={v}>{m.label}</option>))}
        </Select>
        <Input label="Dari tanggal" type="date" value={f.dateFrom} onChange={on("dateFrom")} />
        <Input label="Sampai tanggal" type="date" value={f.dateTo} onChange={on("dateTo")} />
      </div>

      {error && <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Table>
        <thead>
          <tr>
            <Th>Tanggal</Th>
            <Th>Pengeluaran</Th>
            <Th>Kategori</Th>
            <Th>Supplier</Th>
            <Th className="text-right">Jumlah</Th>
            <Th className="text-right">Terbayar</Th>
            <Th>Status</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={items.length === 0}
          cols={8}
          emptyTitle={filtered ? "Tidak ada pengeluaran yang cocok" : "Belum ada pengeluaran"}
          emptyHint={filtered ? "Coba ubah filter." : "Klik Catat Pengeluaran untuk mulai."}
        >
          {items.map((e) => (
            <tr key={e.id} className="hover:bg-gray-50">
              <Td className="whitespace-nowrap">{formatDate(e.transactionDate)}</Td>
              <Td>
                <div className="font-medium">{e.name}</div>
                <div className="text-xs text-gray-500">
                  {e.project ? <Link to={`/projects/${e.project.id}`} className="hover:underline">{e.project.code}</Link> : "Operasional"}
                </div>
              </Td>
              <Td>{expenseCategoryLabels[e.category]}</Td>
              <Td>{e.supplier?.companyName ?? "—"}</Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(e.amount)}</Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(e.amountPaid)}</Td>
              <Td><Badge tone={paymentStatusMeta[e.paymentStatus].tone}>{paymentStatusMeta[e.paymentStatus].label}</Badge></Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <button onClick={() => setPaying(e)} aria-label="Pembayaran" className="text-gray-500 hover:text-gray-900"><Wallet size={16} /></button>
                  <button onClick={() => setForm(e)} aria-label="Edit" className="text-gray-500 hover:text-gray-900"><Pencil size={16} /></button>
                  <button onClick={() => setDeleting(e)} aria-label="Hapus" className="text-gray-500 hover:text-red-600"><Trash2 size={16} /></button>
                </div>
              </Td>
            </tr>
          ))}
        </TableBody>
      </Table>
      <Pagination meta={meta} onPage={setPage} />

      {form && (
        <ExpenseFormModal expense={form === "new" ? null : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); changed(); }} />
      )}
      {paying && <ExpensePaymentModal expense={paying} onClose={() => setPaying(null)} onChanged={changed} />}
      {deleting && (
        <ConfirmDialog
          title="Hapus pengeluaran?"
          message={`Pengeluaran "${deleting.name}" akan dihapus permanen. Pengeluaran yang sudah ada pembayarannya tidak bisa dihapus.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api(`/expenses/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            changed();
          }}
        />
      )}
    </div>
  );
}