import { useState } from "react";
import type { ReactNode } from "react"
import { PageHeader } from "../../components/ui/PageHeader";
import { useFetch } from "../../hooks/useFetch";
import { formatIDR } from "../../lib/format";
import type { FinanceSummary } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { ExpensesTab } from "./ExpensesTab";
import { InvoicesTab } from "./InvoicesTab";

function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "red" }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${tone === "red" ? "text-red-600" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function FinancePage() {
  const isAdmin = useAuth().user?.role === "ADMIN";
  const [tab, setTab] = useState<"invoices" | "expenses">("invoices");
  const summary = useFetch<FinanceSummary>("/finance/summary");
  const s = summary.data;

  const tabClass = (active: boolean) =>
    `border-b-2 px-3 py-2 text-sm font-medium ${active ? "border-accent-600 text-accent-700" : "border-transparent text-gray-500 hover:text-gray-900"}`;

  return (
    <div>
      <PageHeader title="Finance" description="Invoice, piutang, pengeluaran, dan laba. Semua angka dihitung dari catatan di database." />

      {summary.error && <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{summary.error}</p>}
      {s && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Pendapatan (invoice terbit)" value={formatIDR(s.invoiced)} hint="Termasuk PPN" />
          <Stat label="Kas diterima" value={formatIDR(s.received)} />
          <Stat label="Piutang" value={formatIDR(s.outstanding)} />
          <Stat
            label="Lewat jatuh tempo"
            value={formatIDR(s.overdueAmount)}
            hint={`${s.overdueCount} invoice`}
            tone={s.overdueCount > 0 ? "red" : undefined}
          />
          {isAdmin && s.totalExpenses !== undefined && (
            <>
              <Stat label="Biaya proyek tercatat" value={formatIDR(s.projectCosts)} />
              <Stat label="Biaya operasional" value={formatIDR(s.operatingExpenses)} />
              <Stat label="Utang ke supplier" value={formatIDR(s.payables)} hint={`Sudah dibayar ${formatIDR(s.costsPaid)}`} />
              <Stat
                label="Laba kotor"
                value={formatIDR(s.grossProfit)}
                hint={`Margin ${s.grossMarginPercent ? `${s.grossMarginPercent}%` : "—"} · Laba bersih ${formatIDR(s.netProfit)}`}
              />
            </>
          )}
        </div>
      )}

      <div className="mb-4 flex gap-2 border-b border-gray-200">
        <button className={tabClass(tab === "invoices")} onClick={() => setTab("invoices")}>Invoice & Piutang</button>
        {isAdmin && <button className={tabClass(tab === "expenses")} onClick={() => setTab("expenses")}>Pengeluaran</button>}
      </div>

      {tab === "invoices" || !isAdmin ? <InvoicesTab /> : <ExpensesTab onChanged={summary.reload} />}
    </div>
  );
}