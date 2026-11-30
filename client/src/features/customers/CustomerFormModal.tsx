import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Textarea } from "../../components/ui/Textarea";
import type { Customer } from "../../types/models";

type Props = {
  customer: Customer | null;
  onClose: () => void;
  onSaved: () => void;
};

const industrySuggestions = [
  "Manufacturing",
  "Automotive",
  "Metal Fabrication",
  "Oil & Gas",
  "Food & Beverage",
  "Plastics & Packaging",
  "Mining",
  "Construction",
  "Electronics",
];

export function CustomerFormModal({ customer, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    companyName: customer?.companyName ?? "",
    industry: customer?.industry ?? "",
    contactPerson: customer?.contactPerson ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    address: customer?.address ?? "",
    taxId: customer?.taxId ?? "",
    notes: customer?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      await api(customer ? `/customers/${customer.id}` : "/customers", {
        method: customer ? "PUT" : "POST",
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
      title={customer ? "Edit Customer" : "Tambah Customer"}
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
          <Input
            label="Industri"
            list="industry-list"
            value={form.industry}
            onChange={set("industry")}
            error={errors.industry?.[0]}
          />
          <datalist id="industry-list">
            {industrySuggestions.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
          <Input
            label="Contact Person / PIC *"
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
            label="NPWP (opsional)"
            value={form.taxId}
            onChange={set("taxId")}
            error={errors.taxId?.[0]}
          />
        </div>
        <Textarea
          label="Alamat Perusahaan"
          value={form.address}
          onChange={set("address")}
          error={errors.address?.[0]}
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
