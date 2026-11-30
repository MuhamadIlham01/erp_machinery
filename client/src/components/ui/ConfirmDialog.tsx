import { useState } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

type Props = {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Hapus",
  onConfirm,
  onClose,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setLoading(true);
    setError("");
    try {
      await onConfirm(); // pemanggil menutup dialog setelah sukses
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses");
      setLoading(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-gray-700">{message}</p>
      {error && (
        <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button variant="danger" onClick={run} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
