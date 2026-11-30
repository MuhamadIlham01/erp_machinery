import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, qs } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { useDebounce } from "../../hooks/useDebounce";
import { useList } from "../../hooks/useFetch";
import { entries, supplierCategoryLabels } from "../../lib/labels";
import type { Supplier } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { SupplierFormModal } from "./SupplierFormModal";

export function SuppliersPage() {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<Supplier | "new" | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);
  const debounced = useDebounce(search);

  const { items, meta, loading, error, reload } = useList<Supplier>(
    `/suppliers${qs({ search: debounced, category, page, pageSize: 10, sortBy: "companyName", sortOrder: "asc" })}`,
  );
  const filtered = Boolean(debounced || category);

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Pemasok mesin, suku cadang, dan jasa servis."
        action={
          <Button onClick={() => setForm("new")}>
            <Plus size={16} className="mr-1.5" /> Tambah Supplier
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_240px]">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nama perusahaan atau kontak..."
        />
        <Select
          aria-label="Filter kategori"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Semua kategori</option>
          {entries(supplierCategoryLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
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
            <Th>Kategori</Th>
            <Th>Kontak</Th>
            <Th>Lokasi</Th>
            <Th>Proyek</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={items.length === 0}
          cols={6}
          emptyTitle={
            filtered ? "Tidak ada supplier yang cocok" : "Belum ada supplier"
          }
          emptyHint={
            filtered
              ? "Coba ubah kata kunci atau filter."
              : "Klik Tambah Supplier untuk mulai."
          }
        >
          {items.map((s) => (
            <tr key={s.id} className="hover:bg-gray-50">
              <Td>
                <Link
                  to={`/suppliers/${s.id}`}
                  className="font-medium text-accent-700 hover:underline"
                >
                  {s.companyName}
                </Link>
              </Td>
              <Td>
                <Badge tone="blue">{supplierCategoryLabels[s.category]}</Badge>
              </Td>
              <Td>
                <div>{s.contactPerson ?? "—"}</div>
                <div className="text-xs text-gray-500">
                  {s.phone ?? s.email}
                </div>
              </Td>
              <Td>{s.location ?? "—"}</Td>
              <Td>{s._count?.projects ?? 0}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setForm(s)}
                    aria-label="Edit"
                    className="text-gray-500 hover:text-gray-900"
                  >
                    <Pencil size={16} />
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => setDeleting(s)}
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
        <SupplierFormModal
          supplier={form === "new" ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus supplier?"
          message={`Supplier "${deleting.companyName}" akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await api(`/suppliers/${deleting.id}`, { method: "DELETE" });
            setDeleting(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
