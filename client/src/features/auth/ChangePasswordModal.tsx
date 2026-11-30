import { type FormEvent, useState } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setErrors({});
    if (form.newPassword !== form.confirm) return setErrors({ confirm: ["Konfirmasi password tidak sama"] });
    setLoading(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      else setError(err instanceof Error ? err.message : "Gagal mengganti password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Ganti Password" onClose={onClose}>
      {done ? (
        <div className="space-y-4">
          <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
            Password berhasil diganti. Sesi di perangkat lain otomatis keluar.
          </p>
          <div className="flex justify-end">
            <Button onClick={onClose}>Tutup</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="Password saat ini" type="password" autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} error={errors.currentPassword?.[0]} />
          <Input label="Password baru" type="password" autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} error={errors.newPassword?.[0]} />
          <Input label="Ulangi password baru" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} error={errors.confirm?.[0]} />
          <p className="text-xs text-gray-500">Minimal 8 karakter, mengandung huruf dan angka.</p>
          {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" loading={loading}>
              Simpan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}