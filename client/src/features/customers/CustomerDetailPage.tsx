import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { api, qs } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PageHeader } from "../../components/ui/PageHeader";
import { formatDate } from "../../lib/format";
import { useFetch, useList } from "../../hooks/useFetch";
import type { Customer, Project } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { ProjectsTable } from "../projects/ProjectsTable";
import { CustomerFormModal } from "./CustomerFormModal";

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const customer = useFetch<Customer>(`/customers/${id}`);
  const projects = useList<Project>(
    `/projects${qs({ customerId: id, pageSize: 50, sortBy: "createdAt" })}`,
  );
  const c = customer.data;

  if (customer.loading && !c)
    return <p className="text-sm text-gray-500">Memuat...</p>;
  if (customer.error || !c) {
    return (
      <div>
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {customer.error || "Customer tidak ditemukan"}
        </p>
        <Link
          to="/customers"
          className="mt-3 inline-block text-sm text-accent-700 hover:underline"
        >
          Kembali ke daftar customer
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        to="/customers"
        className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={14} /> Customers
      </Link>
      <PageHeader
        title={c.companyName}
        description={c.industry ?? undefined}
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
          <Info label="Contact Person / PIC">{c.contactPerson}</Info>
          <Info label="Telepon">{c.phone}</Info>
          <Info label="Email">{c.email}</Info>
          <Info label="NPWP">{c.taxId}</Info>
          <Info label="Dibuat">{formatDate(c.createdAt)}</Info>
          <Info label="Alamat">{c.address}</Info>
          <Info label="Catatan">{c.notes}</Info>
        </dl>
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Proyek customer ini</h2>
        <ProjectsTable
          projects={projects.items}
          loading={projects.loading}
          hideCustomer
          emptyTitle="Belum ada proyek untuk customer ini"
        />
      </div>

      {editing && (
        <CustomerFormModal
          customer={c}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            customer.reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Hapus customer?"
          message={`Customer "${c.companyName}" akan dihapus permanen.`}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await api(`/customers/${c.id}`, { method: "DELETE" });
            navigate("/customers");
          }}
        />
      )}
    </div>
  );
}
