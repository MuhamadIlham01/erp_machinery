import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, qs } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { formatDate } from "../../lib/format";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch, useList } from "../../hooks/useFetch";
import type { Customer } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { CustomerFormModal } from "./CustomerFormModal";

export function CustomersPage() {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<Customer | "new" | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);
  const debounced = useDebounce(search);

  const { items, meta, loading, error, reload } = useList<Customer>(
    `/customers${qs({ search: debounced, industry, page, pageSize: 10, sortBy: "companyName", sortOrder: "asc" })}`,
  );
  const industries = useFetch<string[]>("/customers/industries");

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Data perusahaan pelanggan dan kontak PIC."
        action={
          <Button onClick={() => setForm("new")}>
            <Plus size={16} className="mr-1.5" /> Tambah Customer
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nama perusahaan atau PIC..."
        />
        <Select
          aria-label="Filter industri"
          value={industry}
          onChange={(e) => {
            setIndustry(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Semua industri</option>
          {(industries.data ?? []).map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <Table>
        <thead>
          <tr>
            <Th>Perusahaan</Th>
            <Th>Industri</Th>
            <Th>PIC</Th>
            <Th>Kontak</Th>
            <Th>Proyek</Th>
            <Th>Dibuat</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={items.length === 0}
          cols={7}
          emptyTitle={
            debounced || industry
              ? "Tidak ada customer yang cocok"
              : "Belum ada customer"
          }
          emptyHint={
            debounced || industry
              ? "Coba ubah kata kunci atau filter."
              : "Klik Tambah Customer untuk mulai."
          }
        >
          {items.map((c) => (
            <tr key={c.id} className="hover:bg-gray-50">
              <Td>
                <Link
                  to={`/customers/${c.id}`}
                  className="font-medium text-accent-700 hover:underline"
                >
                  {c.companyName}
                </Link>
              </Td>
              <Td>{c.industry ?? "—"}</Td>
              <Td>{c.contactPerson}</Td>
              <Td>
                <div>{c.phone ?? "—"}</div>
                <div className="text-xs text-gray-500">{c.email}</div>
              </Td>
              <Td>{c._count?.projects ?? 0}</Td>
              <Td>{formatDate(c.createdAt)}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setForm(c)}
                    aria-label="Edit"
                    className="text-gray-500 hover:text-gray-900"
                  >
                    <Pencil size={16} />
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => setDeleting(c)}
                      aria-label="Hapus"
                      className="text-gray-500 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </TableBody>
      </Table>
      <Pagination meta={meta} onPage={setPage} />

      {form && (
        <CustomerFormModal
          customer={form === "new" ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
            industries.reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus customer?"
          message={`Customer "${deleting.companyName}" akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api(`/customers/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            reload();
            industries.reload();
          }}
        />
      )}
    </div>
  );
}
