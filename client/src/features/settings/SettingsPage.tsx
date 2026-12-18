import { useEffect, useRef, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { Trash2, Upload } from "lucide-react";
import { api, ApiError, uploadFile } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { useFetch } from "../../hooks/useFetch";
import type { DateFormat, FullSettings } from "../../types/models";
import { useAppSettings } from "./AppSettingsContext";

const dateFormats: { value: DateFormat; example: string }[] = [
  { value: "DD/MM/YYYY", example: "14/10/2026" },
  { value: "DD MMM YYYY", example: "14 Okt 2026" },
  { value: "YYYY-MM-DD", example: "2026-10-14" },
];

type Form = {
  companyName: string;
  address: string;
  legalAddress: string;
  phone: string;
  email: string;
  signerName: string;
  signerTitle: string;
  dateFormat: DateFormat;
  defaultPpnRate: string;
  defaultDueDays: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
};

export function SettingsPage() {
  const { settings, refresh } = useAppSettings();
  const { data, loading, error } = useFetch<FullSettings>("/settings");
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoError, setLogoError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data && !form) {
      setForm({
        companyName: data.companyName,
        address: data.address ?? "",
        legalAddress: data.legalAddress ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        signerName: data.signerName ?? "",
        signerTitle: data.signerTitle ?? "",
        dateFormat: data.dateFormat,
        defaultPpnRate: String(Number(data.defaultPpnRate)),
        defaultDueDays: String(data.defaultDueDays),
        bankName: data.bankName ?? "",
        bankAccountNumber: data.bankAccountNumber ?? "",
        bankAccountHolder: data.bankAccountHolder ?? "",
      });
    }
  }, [data, form]);

  if (loading && !form)
    return <p className="text-sm text-gray-500">Memuat...</p>;
  if (error || !form || !data)
    return (
      <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        {error || "Gagal memuat pengaturan"}
      </p>
    );

  const set = (k: keyof Form) => (e: { target: { value: string } }) => {
    setSaved(false);
    setForm((f) => (f ? { ...f, [k]: e.target.value } : f));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form || !data) return;
    setSaving(true);
    setErrors({});
    setFormError("");
    setSaved(false);
    try {
      await api("/settings", { method: "PUT", body: JSON.stringify(form) });
      if (form.dateFormat !== data.dateFormat) {
        window.location.reload(); // format tanggal berlaku di seluruh halaman
        return;
      }
      await refresh();
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(err.details);
        setFormError("Periksa kembali isian yang ditandai.");
      } else {
        setFormError(err instanceof Error ? err.message : "Gagal menyimpan");
      }
    } finally {
      setSaving(false);
    }
  }

  async function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoError("");
    if (!/\.(png|jpe?g)$/i.test(file.name))
      return setLogoError("Logo harus PNG atau JPG.");
    if (file.size > 2 * 1024 * 1024)
      return setLogoError("Ukuran logo maksimal 2 MB.");
    setLogoBusy(true);
    try {
      await uploadFile("/settings/logo", file);
      await refresh();
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : "Gagal mengunggah logo",
      );
    } finally {
      setLogoBusy(false);
    }
  }

  async function removeLogo() {
    setLogoBusy(true);
    setLogoError("");
    try {
      await api("/settings/logo", { method: "DELETE" });
      await refresh();
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : "Gagal menghapus logo",
      );
    } finally {
      setLogoBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        title="Settings"
        description="Pengaturan perusahaan dan preferensi aplikasi. Hanya Admin yang dapat mengubahnya."
      />

      <Card title="Logo Perusahaan">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-md border border-gray-200 bg-gray-50">
            {settings?.hasLogo ? (
              <img
                src={`/api/v1/settings/logo?v=${encodeURIComponent(settings.updatedAt)}`}
                alt="Logo"
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <span className="text-xs text-gray-400">Belum ada</span>
            )}
          </div>
          <div className="space-y-2">
            <input
              ref={fileInput}
              type="file"
              accept=".png,.jpg,.jpeg"
              className="hidden"
              onChange={onLogo}
            />
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => fileInput.current?.click()}
                loading={logoBusy}
              >
                <Upload size={14} className="mr-1" /> Unggah Logo
              </Button>
              {settings?.hasLogo && (
                <Button
                  variant="secondary"
                  onClick={removeLogo}
                  disabled={logoBusy}
                >
                  <Trash2 size={14} className="mr-1" /> Hapus
                </Button>
              )}
            </div>
            <p className="text-xs text-gray-500">
              PNG atau JPG, maks. 2 MB, sebaiknya persegi. Dipakai di sidebar
              dan kop surat PDF.
            </p>
            {logoError && <p className="text-sm text-red-600">{logoError}</p>}
          </div>
        </div>
      </Card>

      <form onSubmit={submit} className="space-y-5">
        <Card title="Data Perusahaan">
          <div className="space-y-4">
            <Input
              label="Nama Perusahaan *"
              value={form.companyName}
              onChange={set("companyName")}
              error={errors.companyName?.[0]}
            />
            <Textarea
              label="Alamat Bisnis (kop surat & footer)"
              value={form.address}
              onChange={set("address")}
              error={errors.address?.[0]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Telepon"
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
            </div>
          </div>
        </Card>

        <Card title="Dokumen Hukum (MoU)">
          <div className="space-y-4">
            <Textarea
              label="Alamat di dokumen hukum"
              value={form.legalAddress}
              onChange={set("legalAddress")}
              error={errors.legalAddress?.[0]}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nama Penandatangan"
                value={form.signerName}
                onChange={set("signerName")}
                error={errors.signerName?.[0]}
              />
              <Input
                label="Jabatan"
                value={form.signerTitle}
                onChange={set("signerTitle")}
                error={errors.signerTitle?.[0]}
              />
            </div>
          </div>
        </Card>

        <Card title="Rekening Bank (untuk invoice)">
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Nama Bank"
              value={form.bankName}
              onChange={set("bankName")}
              error={errors.bankName?.[0]}
            />
            <Input
              label="Nomor Rekening"
              value={form.bankAccountNumber}
              onChange={set("bankAccountNumber")}
              error={errors.bankAccountNumber?.[0]}
            />
            <Input
              label="Atas Nama"
              value={form.bankAccountHolder}
              onChange={set("bankAccountHolder")}
              error={errors.bankAccountHolder?.[0]}
            />
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Dicetak di invoice PDF bila nama bank dan nomor rekening terisi.
            Atas nama kosong berarti memakai nama perusahaan.
          </p>
        </Card>

        <Card title="Preferensi Aplikasi">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Mata Uang" value="IDR" disabled>
              <option value="IDR">IDR (Rupiah Indonesia)</option>
            </Select>
            <Select
              label="Format Tanggal"
              value={form.dateFormat}
              onChange={set("dateFormat")}
              error={errors.dateFormat?.[0]}
            >
              {dateFormats.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.value} (contoh: {f.example})
                </option>
              ))}
            </Select>
            <Input
              label="Tarif PPN default (%)"
              inputMode="decimal"
              value={form.defaultPpnRate}
              onChange={(e) => {
                setSaved(false);
                setForm((f) =>
                  f
                    ? {
                        ...f,
                        defaultPpnRate: e.target.value.replace(/[^\d.]/g, ""),
                      }
                    : f,
                );
              }}
              error={errors.defaultPpnRate?.[0]}
            />
            <Input
              label="Jatuh tempo invoice default (hari)"
              inputMode="numeric"
              value={form.defaultDueDays}
              onChange={(e) => {
                setSaved(false);
                setForm((f) =>
                  f
                    ? {
                        ...f,
                        defaultDueDays: e.target.value.replace(/\D/g, ""),
                      }
                    : f,
                );
              }}
              error={errors.defaultDueDays?.[0]}
            />
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Tarif PPN dan jatuh tempo default hanya mengisi form invoice baru.
            Tiap invoice tetap bisa diubah.
          </p>
        </Card>

        {formError && (
          <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">
            {formError}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}>
            Simpan Pengaturan
          </Button>
          {saved && <span className="text-sm text-green-700">Tersimpan.</span>}
        </div>
      </form>
    </div>
  );
}