import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { entries, supplierCategoryLabels } from "../../lib/labels";
import type { Supplier } from "../../types/models";

type Props = {
  supplier: Supplier | null;
  onClose: () => void;
  onSaved: () => void;
};

export function SupplierFormModal({ supplier, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    companyName: supplier?.companyName ?? "",
    category: supplier?.category ?? "CNC_MACHINES",
    contactPerson: supplier?.contactPerson ?? "",
    phone: supplier?.phone ?? "",
    email: supplier?.email ?? "",
    location: supplier?.location ?? "",
    website: supplier?.website ?? "",
    notes: supplier?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      await api(supplier ? `/suppliers/${supplier.id}` : "/suppliers", {
        method: supplier ? "PUT" : "POST",
        body: JSON.stringify(form),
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
      title={supplier ? "Edit Supplier" : "Tambah Supplier"}
      onClose={onClose}
      wide
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nama Perusahaan *"
            value={form.companyName}
            onChange={set("companyName")}
            error={errors.companyName?.[0]}
          />
          <Select
            label="Kategori *"
            value={form.category}
            onChange={set("category")}
            error={errors.category?.[0]}
          >
            {entries(supplierCategoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Input
            label="Contact Person"
            value={form.contactPerson}
            onChange={set("contactPerson")}
            error={errors.contactPerson?.[0]}
          />
          <Input
            label="Nomor Telepon"
            value={form.phone}
            onChange={set("phone")}
            error={errors.phone?.[0]}
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={set("email")}
            error={errors.email?.[0]}
          />
          <Input
            label="Lokasi"
            value={form.location}
            onChange={set("location")}
            error={errors.location?.[0]}
          />
          <Input
            label="Website (opsional)"
            placeholder="https://"
            value={form.website}
            onChange={set("website")}
            error={errors.website?.[0]}
          />
        </div>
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
