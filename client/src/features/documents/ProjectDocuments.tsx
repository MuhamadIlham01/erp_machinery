import { useFetch } from "../../hooks/useFetch";
import type { Invoice, Mou, Project, Quotation } from "../../types/models";
import { InvoicesCard } from "./InvoicesCard";
import { MouCard } from "./MouCard";
import { QuotationsCard } from "./QuotationsCard";

type Props = { project: Project; onChanged: () => void };

export function ProjectDocuments({ project, onChanged }: Props) {
  const quotations = useFetch<Quotation[]>(
    `/projects/${project.id}/quotations`,
  );
  const mou = useFetch<Mou | null>(`/projects/${project.id}/mou`);
  const invoices = useFetch<Invoice[]>(`/projects/${project.id}/invoices`);

  // Setelah perubahan apa pun: muat ulang dokumen, serta proyek dan riwayat (status & ringkasan bisa berubah)
  const refresh = () => {
    quotations.reload();
    mou.reload();
    invoices.reload();
    onChanged();
  };

  return (
    <>
      <QuotationsCard
        project={project}
        quotations={quotations.data ?? []}
        loading={quotations.loading && !quotations.data}
        error={quotations.error}
        locked={mou.data?.status === "SIGNED"}
        onChanged={refresh}
      />
      <MouCard
        project={project}
        mou={mou.data}
        quotations={quotations.data ?? []}
        loading={mou.loading && !mou.data}
        error={mou.error}
        onChanged={refresh}
      />
      <InvoicesCard
        projectId={project.id}
        mou={mou.data}
        invoices={invoices.data ?? []}
        loading={invoices.loading && !invoices.data}
        error={invoices.error}
        onChanged={refresh}
      />
    </>
  );
}
