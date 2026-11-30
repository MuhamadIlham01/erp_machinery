export class ApiError extends Error {
  status: number;
  details?: Record<string, string[]>;

  constructor(
    status: number,
    message: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export type PageMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`/api/v1${path}`, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const json = await res.json().catch(() => null);
    // Sesi tidak berlaku lagi (mis. password direset atau akun dinonaktifkan): kembali ke halaman login.
  if (res.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("auth:expired"));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      json?.error?.message ?? "Terjadi kesalahan",
      json?.error?.details,
    );
  }
  return json;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return (await request(path, options)).data as T;
}

export async function apiList<T>(
  path: string,
): Promise<{ items: T[]; meta: PageMeta }> {
  const json = await request(path);
  return { items: json.data as T[], meta: json.meta as PageMeta };
}

// Membuat query string, parameter kosong dilewati
export function qs(params: Record<string, string | number | null | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// Mengunduh file (mis. PDF) dengan cookie login, lalu memicu penyimpanan di browser.
export async function downloadFile(path: string, filename: string) {
  const res = await fetch(`/api/v1${path}`, { credentials: "include" });
  if (!res.ok) {
    const json = await res.json().catch(() => null);
    throw new ApiError(res.status, json?.error?.message ?? "Gagal mengunduh file");
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function uploadFile<T>(path: string, file: File): Promise<T> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`/api/v1${path}`, { method: "POST", credentials: "include", body });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.error?.message ?? "Gagal mengunggah file", json?.error?.details);
  return json.data as T;
}