import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { useFetch } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import { projectStatusMeta } from "../../lib/labels";
import type { DashboardData, DashboardProject } from "../../types/models";
import { useAuth } from "../auth/AuthContext";

const compact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

function Stat({ label, value, hint, tag, tone }: { label: string; value: ReactNode; hint?: string; tag?: string; tone?: "red" }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-500">{label}</p>
        {tag && <Badge tone={tag === "Estimasi" ? "amber" : "gray"}>{tag}</Badge>}
      </div>
      <p className={`mt-1 text-lg font-semibold ${tone === "red" ? "text-red-600" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

function ProjectList({ items, empty }: { items: DashboardProject[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <Link to={`/projects/${p.id}`} className="block truncate text-sm font-medium text-accent-700 hover:underline">
              {p.name}
            </Link>
            <p className="truncate text-xs text-gray-500">
              {p.code} · {p.customerName}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <Badge tone={projectStatusMeta[p.status].tone}>{projectStatusMeta[p.status].label}</Badge>
            <span className="text-xs text-gray-600">{formatIDR(p.effectivePrice)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DashboardPage() {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const { data, loading, error } = useFetch<DashboardData>("/dashboard");

  if (loading && !data) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error || "Gagal memuat dashboard"}</p>
      </div>
    );
  }

  const k = data.kpis;
  const hasChartData = data.series.some((s) => s.revenue > 0 || s.cash > 0 || (s.expenses ?? 0) > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Ringkasan bisnis dari catatan di database. Pendapatan dan kas dibedakan dengan jelas." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Proyek / Deal" value={k.totalProjects} hint={`${k.pipelineProjects} masih di pipeline`} />
        <Stat label="Proyek Aktif" value={k.activeProjects} hint="Status Won dan In Progress" />
        <Stat label="Pendapatan" tag="Invoice terbit" value={formatIDR(k.invoiced)} hint="Total invoice aktif, termasuk PPN" />
        <Stat label="Kas Diterima" tag="Aktual" value={formatIDR(k.received)} hint="Hanya pembayaran yang sudah masuk" />
        <Stat
          label="Piutang Customer"
          value={formatIDR(k.outstanding)}
          tone={k.overdueCount > 0 ? "red" : undefined}
          hint={k.overdueCount > 0 ? `${k.overdueCount} invoice lewat jatuh tempo (${formatIDR(k.overdueAmount)})` : "Tidak ada yang terlambat"}
        />
        {isAdmin && k.totalExpenses !== undefined && (
          <>
            <Stat label="Total Pengeluaran" tag="Tercatat" value={formatIDR(k.totalExpenses)} hint={`Sudah dibayar ${formatIDR(k.costsPaid)}`} />
            <Stat
              label="Laba Kotor"
              value={formatIDR(k.grossProfit)}
              hint={`Margin ${k.grossMarginPercent ? `${k.grossMarginPercent}%` : "—"} · pendapatan − biaya proyek`}
            />
          </>
        )}
        <Stat label="Nilai Pipeline" tag="Estimasi" value={formatIDR(k.pipelineValue)} hint="Lead, Quotation, dan Negotiation" />
      </div>

      {isAdmin && k.ppnOutput !== undefined && (
        <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
          PPN keluaran yang termasuk dalam pendapatan: <strong>{formatIDR(k.ppnOutput)}</strong>. PPN ini disetor ke negara, bukan laba. Konfirmasikan perlakuannya dengan akuntan.
        </p>
      )}

      <Card title="Pendapatan, Kas, dan Pengeluaran (12 bulan terakhir)">
        {hasChartData ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => compact.format(v)} />
                <Tooltip formatter={(v) => formatIDR(Number(v ?? 0))} cursor={{ fill: "#f3f4f6" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name="Pendapatan (invoice terbit)" fill="#4f46e5" radius={[3, 3, 0, 0]} />
                <Bar dataKey="cash" name="Kas diterima" fill="#16a34a" radius={[3, 3, 0, 0]} />
                {isAdmin && <Bar dataKey="expenses" name="Pengeluaran" fill="#9ca3af" radius={[3, 3, 0, 0]} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-gray-500">Belum ada invoice, pembayaran, atau pengeluaran dalam 12 bulan terakhir.</p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Deal Aktif" action={<Link to="/projects" className="text-xs text-accent-700 hover:underline">Semua proyek</Link>}>
          <ProjectList items={data.activeDeals} empty="Belum ada deal aktif." />
        </Card>
        <Card title="Proyek Terbaru">
          <ProjectList items={data.recentProjects} empty="Belum ada proyek." />
        </Card>
      </div>

      <Card
        title="Invoice Belum Lunas"
        action={<Link to="/finance" className="text-xs text-accent-700 hover:underline">Buka Finance</Link>}
      >
        {data.outstandingInvoices.length === 0 ? (
          <p className="text-sm text-gray-500">Semua invoice sudah lunas.</p>
        ) : (
          <>
            <ul className="divide-y divide-gray-100">
              {data.outstandingInvoices.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm">
                      <span className="font-mono text-xs">{i.invoiceNumber}</span> · {i.customerName}
                    </p>
                    <p className="text-xs text-gray-500">
                      <Link to={`/projects/${i.projectId}`} className="hover:underline">{i.projectCode}</Link> · jatuh tempo {formatDate(i.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {i.overdue && <Badge tone="red">Terlambat</Badge>}
                    <span className="text-sm font-medium">{formatIDR(i.outstanding)}</span>
                  </div>
                </li>
              ))}
            </ul>
            {data.outstandingCount > data.outstandingInvoices.length && (
              <p className="mt-2 text-xs text-gray-500">+ {data.outstandingCount - data.outstandingInvoices.length} invoice lainnya.</p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}