import { useState } from "react";
import { Plus } from "lucide-react";
import { qs } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch, useList } from "../../hooks/useFetch";
import {
  entries,
  projectStatusMeta,
  transactionTypeLabels,
} from "../../lib/labels";
import type { Option, Project } from "../../types/models";
import { ProjectFormModal } from "./ProjectFormModal";
import { ProjectsTable } from "./ProjectsTable";

export function ProjectsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [transactionType, setTransactionType] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const debounced = useDebounce(search);

  const customers = useFetch<Option[]>("/customers/options");
  const suppliers = useFetch<Option[]>("/suppliers/options");
  const { items, meta, loading, error, reload } = useList<Project>(
    `/projects${qs({ search: debounced, status, transactionType, customerId, supplierId, page, pageSize: 10 })}`,
  );
  const filtered = Boolean(
    debounced || status || transactionType || customerId || supplierId,
  );

  const onFilter =
    (setter: (v: string) => void) => (e: { target: { value: string } }) => {
      setter(e.target.value);
      setPage(1);
    };

  return (
    <div>
      <PageHeader
        title="Projects / Deals"
        description="Peluang bisnis dan transaksi mesin, suku cadang, serta jasa."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} className="mr-1.5" /> Proyek Baru
          </Button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Cari nama proyek atau kode (mis. PRJ-2026-0001)..."
          />
        </div>
        <Select
          aria-label="Filter status"
          value={status}
          onChange={onFilter(setStatus)}
        >
          <option value="">Semua status</option>
          {Object.entries(projectStatusMeta).map(([value, m]) => (
            <option key={value} value={value}>
              {m.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter tipe"
          value={transactionType}
          onChange={onFilter(setTransactionType)}
        >
          <option value="">Semua tipe</option>
          {entries(transactionTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter customer"
          value={customerId}
          onChange={onFilter(setCustomerId)}
        >
          <option value="">Semua customer</option>
          {(customers.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.companyName}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter supplier"
          value={supplierId}
          onChange={onFilter(setSupplierId)}
        >
          <option value="">Semua supplier</option>
          {(suppliers.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.companyName}
            </option>
          ))}
        </Select>
      </div>

      {error && (
        <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <ProjectsTable
        projects={items}
        loading={loading}
        emptyTitle={
          filtered ? "Tidak ada proyek yang cocok" : "Belum ada proyek"
        }
        emptyHint={
          filtered
            ? "Coba ubah kata kunci atau filter."
            : "Klik Proyek Baru untuk mulai."
        }
      />
      <Pagination meta={meta} onPage={setPage} />

      {creating && (
        <ProjectFormModal
          project={null}
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            reload();
          }}
        />
      )}
    </div>
  );
}
