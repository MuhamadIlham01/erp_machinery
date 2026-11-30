import { type FormEvent, useState } from "react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import type { AppUser } from "../../types/models";

export function ResetPasswordModal({ user, onClose }: { user: AppUser; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api(`/users/${user.id}/reset-password`, { method: "POST", body: JSON.stringify({ newPassword: password }) });
      setDone(true);
    } catch (err) {
      const detail = err instanceof ApiError ? err.details?.newPassword?.[0] : undefined;
      setError(detail ?? (err instanceof Error ? err.message : "Gagal mereset password"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title={`Reset Password · ${user.name}`} onClose={onClose}>
      {done ? (
        <div className="space-y-4">
          <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">Password direset. Sesi aktif user ini otomatis keluar. Sampaikan password baru kepadanya.</p>
          <div className="flex justify-end">
            <Button onClick={onClose}>Tutup</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="Password baru *" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="text-xs text-gray-500">Minimal 8 karakter, mengandung huruf dan angka.</p>
          {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" loading={loading}>
              Reset Password
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}