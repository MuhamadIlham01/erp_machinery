import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, Info } from "../../components/ui/Card";
import { useList } from "../../hooks/useFetch";
import { formatDate, formatIDR } from "../../lib/format";
import { expenseCategoryLabels, paymentStatusMeta } from "../../lib/labels";
import type { Expense, Project } from "../../types/models";
import { ExpenseFormModal } from "../finance/ExpenseFormModal";
import { ExpensePaymentModal } from "../finance/ExpensePaymentModal";

type Props = { project: Project; onChanged: () => void };

export function ProjectActualsCard({ project, onChanged }: Props) {
  const expenses = useList<Expense>(`/expenses?projectId=${project.id}&pageSize=100&sortBy=transactionDate&sortOrder=asc`);
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState<Expense | null>(null);
  const changed = () => {
    expenses.reload();
    onChanged();
  };

  const profit = Number(project.actualProfit ?? 0);
  const est = project.estimatedProfit;

  return (
    <Card
      title="Laba Aktual & Pengeluaran Proyek"
      action={
        <Button variant="secondary" onClick={() => setAdding(true)}>
          <Plus size={14} className="mr-1" /> Catat Pengeluaran
        </Button>
      }
    >
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Info label="Pendapatan diakui">{formatIDR(project.actualRevenue)}</Info>
        <Info label="Biaya tercatat">{formatIDR(project.actualCosts)}</Info>
        <Info label="Laba aktual">
          <span className={`font-semibold ${profit < 0 ? "text-red-600" : ""}`}>{formatIDR(project.actualProfit)}</span>
        </Info>
        <Info label="Margin aktual">{project.actualMarginPercent ? `${project.actualMarginPercent}%` : "— (belum ada pendapatan)"}</Info>
        <Info label="Kas keluar ke supplier">{formatIDR(project.costsPaid)}</Info>
        <Info label="Estimasi laba (pembanding)">{est !== undefined ? formatIDR(est) : "—"}</Info>
      </dl>
      <p className="mt-3 text-xs text-gray-500">
        Laba aktual = total invoice aktif (termasuk PPN) dikurangi biaya yang dicatat. Selama belum semua termin ditagih, angkanya masih berjalan.
      </p>

      <div className="mt-4 overflow-x-auto">
        {expenses.items.length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada pengeluaran untuk proyek ini.</p>
        ) : (
          <table className="min-w-full text-xs">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-1 pr-4 font-medium">Tanggal</th>
                <th className="py-1 pr-4 font-medium">Pengeluaran</th>
                <th className="py-1 pr-4 text-right font-medium">Jumlah</th>
                <th className="py-1 pr-4 font-medium">Status</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {expenses.items.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap py-1.5 pr-4">{formatDate(e.transactionDate)}</td>
                  <td className="py-1.5 pr-4">
                    {e.name}
                    <span className="text-gray-400"> · {expenseCategoryLabels[e.category]}</span>
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-4 text-right">{formatIDR(e.amount)}</td>
                  <td className="py-1.5 pr-4">
                    <Badge tone={paymentStatusMeta[e.paymentStatus].tone}>{paymentStatusMeta[e.paymentStatus].label}</Badge>
                  </td>
                  <td className="py-1.5 text-right">
                    <button className="text-accent-700 hover:underline" onClick={() => setPaying(e)}>Pembayaran</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {adding && <ExpenseFormModal expense={null} fixedProjectId={project.id} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); changed(); }} />}
      {paying && <ExpensePaymentModal expense={paying} onClose={() => setPaying(null)} onChanged={changed} />}
    </Card>
  );
}