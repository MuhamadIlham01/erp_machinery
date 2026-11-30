import { Link } from "react-router-dom";
import { Badge } from "../../components/ui/Badge";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { formatDate, formatIDR } from "../../lib/format";
import {
  paymentStatusMeta,
  projectStatusMeta,
  transactionTypeLabels,
} from "../../lib/labels";
import type { Project } from "../../types/models";

type Props = {
  projects: Project[];
  loading: boolean;
  hideCustomer?: boolean;
  hideSupplier?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
};

export function ProjectsTable({
  projects,
  loading,
  hideCustomer,
  hideSupplier,
  emptyTitle,
  emptyHint,
}: Props) {
  const cols = 8 + (hideCustomer ? 0 : 1) + (hideSupplier ? 0 : 1);

  return (
    <Table>
      <thead>
        <tr>
          <Th>Kode</Th>
          <Th>Proyek</Th>
          {!hideCustomer && <Th>Customer</Th>}
          {!hideSupplier && <Th>Supplier</Th>}
          <Th>Tipe</Th>
          <Th>Status</Th>
          <Th>Pembayaran</Th>
          <Th className="text-right">Nilai</Th>
          <Th>Estimasi Kirim</Th>
        </tr>
      </thead>
      <TableBody
        loading={loading}
        isEmpty={projects.length === 0}
        cols={cols}
        emptyTitle={emptyTitle ?? "Belum ada proyek"}
        emptyHint={emptyHint}
      >
        {projects.map((p) => (
          <tr key={p.id} className="hover:bg-gray-50">
            <Td className="whitespace-nowrap font-mono text-xs">{p.code}</Td>
            <Td>
              <Link
                to={`/projects/${p.id}`}
                className="font-medium text-accent-700 hover:underline"
              >
                {p.name}
              </Link>
            </Td>
            {!hideCustomer && (
              <Td>
                <Link
                  to={`/customers/${p.customer.id}`}
                  className="hover:underline"
                >
                  {p.customer.companyName}
                </Link>
              </Td>
            )}
            {!hideSupplier && (
              <Td>
                {p.supplier ? (
                  <Link
                    to={`/suppliers/${p.supplier.id}`}
                    className="hover:underline"
                  >
                    {p.supplier.companyName}
                  </Link>
                ) : (
                  <span className="text-gray-400">Belum dipilih</span>
                )}
              </Td>
            )}
            <Td>{transactionTypeLabels[p.transactionType]}</Td>
            <Td>
              <Badge tone={projectStatusMeta[p.status].tone}>
                {projectStatusMeta[p.status].label}
              </Badge>
            </Td>
            <Td>
              <Badge tone={paymentStatusMeta[p.paymentStatus].tone}>
                {paymentStatusMeta[p.paymentStatus].label}
              </Badge>
            </Td>
            <Td className="whitespace-nowrap text-right">
              {formatIDR(p.effectivePrice)}
            </Td>
            <Td className="whitespace-nowrap">
              {formatDate(p.expectedDeliveryDate)}
            </Td>
          </tr>
        ))}
      </TableBody>
    </Table>
  );
}
