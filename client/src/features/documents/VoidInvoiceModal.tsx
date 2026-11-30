import { useState } from "react";
import { api } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Textarea } from "../../components/ui/Textarea";
import type { Invoice } from "../../types/models";

type Props = { invoice: Invoice; onClose: () => void; onDone: () => void };

export function VoidInvoiceModal({ invoice, onClose, onDone }: Props) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setLoading(true);
    setError("");
    try {
      await api(`/invoices/${invoice.id}/void`, {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal void invoice");
      setLoading(false);
    }
  }

  return (
    <Modal title={`Void ${invoice.invoiceNumber}?`} onClose={onClose}>
      <p className="text-sm text-gray-700">
        Invoice akan dibatalkan dan tidak dihitung sebagai pendapatan. Termin
        bisa ditagih ulang dengan invoice baru.
        {invoice.faktur &&
          " Faktur pajak yang sudah dibuat tetap tercatat, pembatalannya di DJP perlu diurus terpisah."}
      </p>
      <div className="mt-3">
        <Textarea
          label="Alasan void *"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {error && (
        <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button
          variant="danger"
          onClick={run}
          loading={loading}
          disabled={!reason.trim()}
        >
          Void Invoice
        </Button>
      </div>
    </Modal>
  );
}
