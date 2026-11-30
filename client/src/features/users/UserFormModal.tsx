import { type FormEvent, useState } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Select } from "../../components/ui/Select";
import type { AppUser } from "../../types/models";

type Props = { user: AppUser | null; isSelf: boolean; onClose: () => void; onSaved: () => void };

export function UserFormModal({ user, isSelf, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "USER",
    isActive: user?.isActive ?? true,
    password: "",
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: "name" | "email" | "role" | "password") => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setFormError("");
    try {
      if (user) {
        await api(`/users/${user.id}`, {
          method: "PUT",
          body: JSON.stringify({ name: form.name, email: form.email, role: form.role, isActive: form.isActive }),
        });
      } else {
        await api("/users", {
          method: "POST",
          body: JSON.stringify({ name: form.name, email: form.email, role: form.role, password: form.password }),
        });
      }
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
    <Modal title={user ? "Edit User" : "Tambah User"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Nama *" value={form.name} onChange={set("name")} error={errors.name?.[0]} />
        <Input label="Email *" type="email" value={form.email} onChange={set("email")} error={errors.email?.[0]} />
        <Select label="Peran" value={form.role} onChange={set("role")} disabled={isSelf} error={errors.role?.[0]}>
          <option value="USER">User (operasional, tanpa data laba)</option>
          <option value="ADMIN">Admin (akses penuh)</option>
        </Select>
        {user ? (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isActive} disabled={isSelf} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
            Akun aktif
          </label>
        ) : (
          <>
            <Input label="Password awal *" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password?.[0]} />
            <p className="text-xs text-gray-500">Minimal 8 karakter, mengandung huruf dan angka. Sampaikan ke user, lalu minta ia menggantinya.</p>
          </>
        )}
        {isSelf && <p className="text-xs text-gray-500">Peran dan status akun Anda sendiri tidak bisa diubah.</p>}
        {formError && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{formError}</p>}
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