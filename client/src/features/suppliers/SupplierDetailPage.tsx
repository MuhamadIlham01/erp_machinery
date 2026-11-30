import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { api, qs } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PageHeader } from "../../components/ui/PageHeader";
import { useFetch, useList } from "../../hooks/useFetch";
import { supplierCategoryLabels } from "../../lib/labels";
import type { Project, Supplier } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { ProjectsTable } from "../projects/ProjectsTable";
import { SupplierFormModal } from "./SupplierFormModal";

export function SupplierDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const supplier = useFetch<Supplier>(`/suppliers/${id}`);
  const projects = useList<Project>(
    `/projects${qs({ supplierId: id, pageSize: 50, sortBy: "createdAt" })}`,
  );
  const s = supplier.data;

  if (supplier.loading && !s)
    return <p className="text-sm text-gray-500">Memuat...</p>;
  if (supplier.error || !s) {
    return (
      <div>
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {supplier.error || "Supplier tidak ditemukan"}
        </p>
        <Link
          to="/suppliers"
          className="mt-3 inline-block text-sm text-accent-700 hover:underline"
        >
          Kembali ke daftar supplier
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        to="/suppliers"
        className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={14} /> Suppliers
      </Link>
      <PageHeader
        title={s.companyName}
        description={supplierCategoryLabels[s.category]}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={14} className="mr-1.5" /> Edit
            </Button>
            {isAdmin && (
              <Button variant="danger" onClick={() => setDeleting(true)}>
                <Trash2 size={14} className="mr-1.5" /> Hapus
              </Button>
            )}
          </div>
        }
      />

      <Card title="Informasi">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Contact Person">{s.contactPerson}</Info>
          <Info label="Telepon">{s.phone}</Info>
          <Info label="Email">{s.email}</Info>
          <Info label="Lokasi">{s.location}</Info>
          <Info label="Website">
            {s.website && (
              <a
                href={s.website}
                target="_blank"
                rel="noreferrer"
                className="text-accent-700 hover:underline"
              >
                {s.website}
              </a>
            )}
          </Info>
          <Info label="Catatan">{s.notes}</Info>
        </dl>
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold">
          Proyek dengan supplier ini
        </h2>
        <ProjectsTable
          projects={projects.items}
          loading={projects.loading}
          hideSupplier
          emptyTitle="Belum ada proyek dengan supplier ini"
        />
      </div>

      {editing && (
        <SupplierFormModal
          supplier={s}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            supplier.reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus supplier?"
          message={`Supplier "${s.companyName}" akan dihapus permanen.`}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await api(`/suppliers/${s.id}`, { method: "DELETE" });
            navigate("/suppliers");
          }}
        />
      )}
    </div>
  );
}
