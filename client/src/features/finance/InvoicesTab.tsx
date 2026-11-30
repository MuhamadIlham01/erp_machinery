import { useState } from "react";
import { Link } from "react-router-dom";
import { qs } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch, useList } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import { paymentStatusMeta } from "../../lib/labels";
import type { FinanceInvoice, Option } from "../../types/models";

export function InvoicesTab() {
  const [f, setF] = useState({ search: "", customerId: "", paymentStatus: "", dateFrom: "", dateTo: "" });
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);
  const debounced = useDebounce(f.search);
  const customers = useFetch<Option[]>("/customers/options");
  const { items, meta, loading, error } = useList<FinanceInvoice>(
    `/finance/invoices${qs({ ...f, search: debounced, overdue: overdue ? "true" : "", page, pageSize: 10 })}`,
  );
  const filtered = Object.values({ ...f, search: debounced }).some(Boolean) || overdue;
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    setPage(1);
  };

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4">
          <SearchInput value={f.search} onChange={(v) => { setF((x) => ({ ...x, search: v })); setPage(1); }} placeholder="Cari nomor invoice..." />
        </div>
        <Select aria-label="Customer" value={f.customerId} onChange={on("customerId")}>
          <option value="">Semua customer</option>
          {(customers.data ?? []).map((c) => (<option key={c.id} value={c.id}>{c.companyName}</option>))}
        </Select>
        <Select aria-label="Status bayar" value={f.paymentStatus} onChange={on("paymentStatus")}>
          <option value="">Semua status bayar</option>
          {Object.entries(paymentStatusMeta).map(([v, m]) => (<option key={v} value={v}>{m.label}</option>))}
        </Select>
        <Input label="Dari tanggal invoice" type="date" value={f.dateFrom} onChange={on("dateFrom")} />
        <Input label="Sampai tanggal invoice" type="date" value={f.dateTo} onChange={on("dateTo")} />
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={overdue} onChange={(e) => { setOverdue(e.target.checked); setPage(1); }} />
          Hanya yang lewat jatuh tempo
        </label>
      </div>

      {error && <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Table>
        <thead>
          <tr>
            <Th>Invoice</Th>
            <Th>Customer / Proyek</Th>
            <Th>Tanggal</Th>
            <Th>Jatuh Tempo</Th>
            <Th className="text-right">Total</Th>
            <Th className="text-right">Terbayar</Th>
            <Th className="text-right">Sisa</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={items.length === 0}
          cols={8}
          emptyTitle={filtered ? "Tidak ada invoice yang cocok" : "Belum ada invoice"}
          emptyHint={filtered ? "Coba ubah filter." : "Invoice diterbitkan dari halaman detail proyek."}
        >
          {items.map((i) => (
            <tr key={i.id} className="hover:bg-gray-50">
              <Td className="whitespace-nowrap">
                <div className="font-mono text-xs">{i.invoiceNumber}</div>
                <div className="text-xs text-gray-500">Termin {i.paymentTerm.sequence}</div>
              </Td>
              <Td>
                <div>{i.customer.companyName}</div>
                <Link to={`/projects/${i.project.id}`} className="text-xs text-accent-700 hover:underline">{i.project.code} · {i.project.name}</Link>
              </Td>
              <Td className="whitespace-nowrap">{formatDate(i.invoiceDate)}</Td>
              <Td className="whitespace-nowrap">{formatDate(i.dueDate)}</Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(i.total)}</Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(i.amountPaid)}</Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(i.outstanding)}</Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {i.paymentStatus && <Badge tone={paymentStatusMeta[i.paymentStatus].tone}>{paymentStatusMeta[i.paymentStatus].label}</Badge>}
                  {i.overdue && <Badge tone="red">Terlambat</Badge>}
                </div>
              </Td>
            </tr>
          ))}
        </TableBody>
      </Table>
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}