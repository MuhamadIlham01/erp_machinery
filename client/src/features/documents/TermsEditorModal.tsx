import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { formatIDR, plainNumber, toDateInput } from "../../lib/format";
import { fromCents, splitByPercent, toCents } from "../../lib/money";
import type { Mou } from "../../types/models";

type Row = { name: string; amount: string; plannedDueDate: string; timing: string };
type Props = { mou: Mou; onClose: () => void; onSaved: () => void };

const SIGN = "Saat penandatanganan Perjanjian";
const HANDOVER = "Setelah instalasi & serah terima";

const presets = [
  { label: "1x (Lunas)", percents: [100], names: ["Pelunasan"], timings: [SIGN] },
  { label: "2x (30/70)", percents: [30, 70], names: ["Down Payment", "Pelunasan"], timings: [SIGN, HANDOVER] },
  { label: "2x (50/50)", percents: [50, 50], names: ["Down Payment", "Pelunasan"], timings: [SIGN, HANDOVER] },
  {
    label: "3x (30/40/30)",
    percents: [30, 40, 30],
    names: ["Down Payment", "Sebelum pengiriman", "Pelunasan"],
    timings: [SIGN, "Sebelum barang dikirim", HANDOVER],
  },
];

const field =
  "block w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent-600/30";

export function TermsEditorModal({ mou, onClose, onSaved }: Props) {
  const [rows, setRows] = useState<Row[]>(
    mou.terms.length > 0
      ? mou.terms.map((t) => ({
          name: t.name,
          amount: plainNumber(t.amount),
          plannedDueDate: toDateInput(t.plannedDueDate),
          timing: t.timing ?? "",
        }))
      : [{ name: "Pelunasan", amount: plainNumber(mou.totalValue), plannedDueDate: "", timing: SIGN }],
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const total = toCents(mou.totalValue);
  const sum = rows.reduce<bigint>((s, r) => s + toCents(r.amount || "0"), 0n);
  const diff = total - sum;
  const balanced = diff === 0n;
  const valid = rows.length > 0 && rows.every((r) => r.name.trim() && toCents(r.amount || "0") > 0n);

  const update = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const applyPreset = (p: (typeof presets)[number]) =>
    setRows(
      splitByPercent(mou.totalValue, p.percents).map((amount, i) => ({
        name: p.names[i],
        amount,
        plannedDueDate: "",
        timing: p.timings[i],
      })),
    );

  function fillRemainder() {
    const last = rows.length - 1;
    const others = rows.slice(0, last).reduce<bigint>((s, r) => s + toCents(r.amount || "0"), 0n);
    const rest = total - others;
    if (rest > 0n) update(last, { amount: fromCents(rest) });
  }

  const percentOf = (amount: string) =>
    total === 0n ? "0" : ((Number(toCents(amount || "0")) / Number(total)) * 100).toFixed(1);

  async function save() {
    setLoading(true);
    setError("");
    try {
      await api(`/mous/${mou.id}/terms`, {
        method: "PUT",
        body: JSON.stringify({
          terms: rows.map((r) => ({
            name: r.name,
            amount: r.amount,
            plannedDueDate: r.plannedDueDate || null,
            timing: r.timing,
          })),
        }),
      });
      onSaved();
    } catch (err) {
      const detail = err instanceof ApiError ? err.details?.terms?.[0] : undefined;
      setError(detail ?? (err instanceof Error ? err.message : "Gagal menyimpan"));
      setLoading(false);
    }
  }

  return (
    <Modal title={`Termin Pembayaran · ${mou.number}`} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-gray-600">Isi cepat:</span>
          {presets.map((p) => (
            <Button key={p.label} type="button" variant="secondary" onClick={() => applyPreset(p)}>
              {p.label}
            </Button>
          ))}
        </div>

        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="space-y-2 rounded-md border border-gray-200 p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_170px_150px_32px] sm:items-start">
                <input
                  aria-label={`Nama termin ${i + 1}`}
                  placeholder="Nama termin (mis. Down Payment)"
                  className={field}
                  value={r.name}
                  onChange={(e) => update(i, { name: e.target.value })}
                />
                <div>
                  <input
                    aria-label={`Nilai termin ${i + 1}`}
                    inputMode="decimal"
                    placeholder="Nilai (IDR)"
                    className={field}
                    value={r.amount}
                    onChange={(e) => update(i, { amount: e.target.value.replace(/[^\d.]/g, "") })}
                  />
                  <p className="mt-0.5 text-xs text-gray-500">{percentOf(r.amount)}% dari MOU</p>
                </div>
                <input
                  aria-label={`Rencana jatuh tempo termin ${i + 1}`}
                  type="date"
                  className={field}
                  value={r.plannedDueDate}
                  onChange={(e) => update(i, { plannedDueDate: e.target.value })}
                />
                <button
                  type="button"
                  aria-label={`Hapus termin ${i + 1}`}
                  onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                  className="p-2 text-gray-500 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <input
                aria-label={`Waktu pembayaran termin ${i + 1}`}
                placeholder="Waktu pembayaran di dokumen MOU (mis. Saat penandatanganan Perjanjian)"
                className={field}
                value={r.timing}
                onChange={(e) => update(i, { timing: e.target.value })}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={rows.length >= 12}
            onClick={() => setRows((rs) => [...rs, { name: `Termin ${rs.length + 1}`, amount: "", plannedDueDate: "", timing: "" }])}
          >
            <Plus size={14} className="mr-1" /> Tambah Termin
          </Button>
          <Button type="button" variant="secondary" onClick={fillRemainder} disabled={rows.length === 0}>
            Isi sisa ke baris terakhir
          </Button>
        </div>

        <div className={`rounded-md p-3 text-sm ${balanced ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
          <div className="flex justify-between">
            <span>Nilai MOU</span>
            <span>{formatIDR(mou.totalValue)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total termin</span>
            <span>{formatIDR(fromCents(sum))}</span>
          </div>
          <div className="flex justify-between font-medium">
            <span>{balanced ? "Sudah sesuai" : diff > 0n ? "Kurang" : "Kelebihan"}</span>
            <span>{balanced ? "✓" : formatIDR(fromCents(diff < 0n ? -diff : diff))}</span>
          </div>
        </div>
        <p className="text-xs text-gray-500">Nilai termin adalah sebelum PPN. PPN 12% ditambahkan saat invoice diterbitkan.</p>

        {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" onClick={save} loading={loading} disabled={!balanced || !valid}>
            Simpan Termin
          </Button>
        </div>
      </div>
    </Modal>
  );
}