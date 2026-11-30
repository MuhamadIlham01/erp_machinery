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
import { plainNumber, toDateInput } from "../../lib/format";
import {
  entries,
  projectStatusMeta,
  transactionTypeLabels,
} from "../../lib/labels";
import type { Option, Project } from "../../types/models";
import { useAuth } from "../auth/AuthContext";

type Props = {
  project: Project | null;
  onClose: () => void;
  onSaved: () => void;
};

export function ProjectFormModal({ project, onClose, onSaved }: Props) {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const customers = useFetch<Option[]>("/customers/options");
  const suppliers = useFetch<Option[]>("/suppliers/options");

  const [form, setForm] = useState({
    name: project?.name ?? "",
    customerId: project?.customerId ?? "",
    supplierId: project?.supplierId ?? "",
    transactionType: project?.transactionType ?? "MACHINE",
    status: "LEAD",
    sellingPrice: plainNumber(project?.sellingPrice),
    estimatedPurchaseCost: plainNumber(project?.estimatedPurchaseCost),
    estimatedAdditionalCosts: plainNumber(project?.estimatedAdditionalCosts),
    expectedDeliveryDate: toDateInput(project?.expectedDeliveryDate),
    description: project?.description ?? "",
    notes: project?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const setMoney = (k: keyof typeof form) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");

    const { status, estimatedPurchaseCost, estimatedAdditionalCosts, ...rest } =
      form;
    const body = {
      ...rest,
      ...(project ? {} : { status }),
      ...(isAdmin
        ? {
            estimatedPurchaseCost: estimatedPurchaseCost || "0",
            estimatedAdditionalCosts: estimatedAdditionalCosts || "0",
          }
        : {}),
    };

    try {
      await api(project ? `/projects/${project.id}` : "/projects", {
        method: project ? "PUT" : "POST",
        body: JSON.stringify(body),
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
    <Modal
      title={project ? `Edit ${project.code}` : "Proyek Baru"}
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Nama Proyek *"
          value={form.name}
          onChange={set("name")}
          error={errors.name?.[0]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Customer *"
            value={form.customerId}
            onChange={set("customerId")}
            error={errors.customerId?.[0]}
          >
            <option value="">Pilih customer...</option>
            {(customers.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName}
              </option>
            ))}
          </Select>
          <Select
            label="Supplier (opsional)"
            value={form.supplierId}
            onChange={set("supplierId")}
            error={errors.supplierId?.[0]}
          >
            <option value="">Belum dipilih</option>
            {(suppliers.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName}
              </option>
            ))}
          </Select>
          <Select
            label="Tipe Transaksi *"
            value={form.transactionType}
            onChange={set("transactionType")}
          >
            {entries(transactionTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          {!project && (
            <Select
              label="Status Awal"
              value={form.status}
              onChange={set("status")}
            >
              {Object.entries(projectStatusMeta).map(([value, m]) => (
                <option key={value} value={value}>
                  {m.label}
                </option>
              ))}
            </Select>
          )}
          <MoneyInput
            label="Harga Penawaran (IDR) *"
            value={form.sellingPrice}
            onChange={setMoney("sellingPrice")}
            error={errors.sellingPrice?.[0]}
          />
          <Input
            label="Estimasi Pengiriman"
            type="date"
            value={form.expectedDeliveryDate}
            onChange={set("expectedDeliveryDate")}
            error={errors.expectedDeliveryDate?.[0]}
          />
        </div>

        {isAdmin ? (
          <div className="grid gap-4 rounded-md border border-gray-200 bg-gray-50 p-3 sm:grid-cols-2">
            <MoneyInput
              label="Estimasi Biaya Pembelian (IDR)"
              value={form.estimatedPurchaseCost}
              onChange={setMoney("estimatedPurchaseCost")}
              error={errors.estimatedPurchaseCost?.[0]}
            />
            <MoneyInput
              label="Estimasi Biaya Tambahan (IDR)"
              value={form.estimatedAdditionalCosts}
              onChange={setMoney("estimatedAdditionalCosts")}
              error={errors.estimatedAdditionalCosts?.[0]}
            />
            <p className="text-xs text-gray-500 sm:col-span-2">
              Hanya terlihat oleh Admin. Laba estimasi dihitung otomatis oleh
              sistem.
            </p>
          </div>
        ) : (
          !project && (
            <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-500">
              Biaya pembelian dan laba diisi oleh Admin setelah proyek dibuat.
            </p>
          )
        )}

        <Textarea
          label="Deskripsi"
          value={form.description}
          onChange={set("description")}
          error={errors.description?.[0]}
        />
        <Textarea
          label="Catatan"
          value={form.notes}
          onChange={set("notes")}
          error={errors.notes?.[0]}
        />

        {formError && (
          <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">
            {formError}
          </p>
        )}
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
