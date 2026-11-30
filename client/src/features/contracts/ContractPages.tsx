import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Paperclip } from "lucide-react";
import { qs } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { useDebounce } from "../../hooks/useDebounce";
import { useList } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import { mouStatusMeta } from "../../lib/labels";
import type { MouListItem } from "../../types/models";

export function ContractsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const { items, meta, loading, error } = useList<MouListItem>(`/mous${qs({ search: debounced, status, page, pageSize: 10 })}`);
  const filtered = Boolean(debounced || status);

  return (
    <div>
      <PageHeader
        title="Kontrak / MoU"
        description="Pencatatan nomor, status, file, dan link Google Drive. MoU dibuat dari halaman detail proyek."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Cari nomor, proyek, atau customer..."
        />
        <Select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Semua status</option>
          {Object.entries(mouStatusMeta).map(([v, m]) => (
            <option key={v} value={v}>
              {m.label}
            </option>
          ))}
        </Select>
      </div>

      {error && <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Table>
        <thead>
          <tr>
            <Th>Nomor</Th>
            <Th>Proyek / Customer</Th>
            <Th>Tanggal</Th>
            <Th>Status</Th>
            <Th className="text-right">Nilai</Th>
            <Th>File</Th>
            <Th>Drive</Th>
          </tr>
        </thead>
        <TableBody
          loading={loading}
          isEmpty={items.length === 0}
          cols={7}
          emptyTitle={filtered ? "Tidak ada MoU yang cocok" : "Belum ada MoU"}
          emptyHint={filtered ? "Coba ubah kata kunci atau filter." : "Buat MoU dari halaman detail proyek."}
        >
          {items.map((m) => (
            <tr key={m.id} className="hover:bg-gray-50">
              <Td className="whitespace-nowrap">
                <div className="font-mono text-xs">{m.number}</div>
                {m.docNumber && <div className="text-xs text-gray-500">{m.docNumber}</div>}
              </Td>
              <Td>
                <Link to={`/projects/${m.project.id}`} className="font-medium text-accent-700 hover:underline">
                  {m.project.name}
                </Link>
                <div className="text-xs text-gray-500">
                  {m.project.code} · {m.project.customer.companyName}
                </div>
              </Td>
              <Td className="whitespace-nowrap">
                {formatDate(m.signedDate ?? m.createdAt)}
                <div className="text-xs text-gray-500">{m.signedDate ? "Ditandatangani" : "Dibuat"}</div>
              </Td>
              <Td>
                <Badge tone={mouStatusMeta[m.status].tone}>{mouStatusMeta[m.status].label}</Badge>
              </Td>
              <Td className="whitespace-nowrap text-right">{formatIDR(m.totalValue)}</Td>
              <Td>
                {m._count.attachments > 0 ? (
                  <span className="inline-flex items-center gap-1 text-sm">
                    <Paperclip size={14} /> {m._count.attachments}
                  </span>
                ) : (
                  <span className="text-gray-400">—</span>
                )}
              </Td>
              <Td>
                {m.driveUrl && m.driveUrl.startsWith("https://") ? (
                  <a href={m.driveUrl} target="_blank" rel="noopener noreferrer" aria-label="Buka Google Drive" className="text-accent-700 hover:text-accent-600">
                    <ExternalLink size={16} />
                  </a>
                ) : (
                  <span className="text-gray-400">—</span>
                )}
              </Td>
            </tr>
          ))}
        </TableBody>
      </Table>
      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}