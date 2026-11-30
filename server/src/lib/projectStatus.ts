import { Prisma, ProjectStatus } from "@prisma/client";

// Memajukan status proyek secara otomatis, hanya jika status saat ini ada di daftar `from`.
// Selalu dicatat di riwayat. Harus dipanggil di dalam transaksi.
export async function advanceProjectStatus(
  tx: Prisma.TransactionClient,
  projectId: string,
  from: ProjectStatus[],
  to: ProjectStatus,
  userId: string,
  note: string,
) {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: { status: true },
  });
  if (!project || !from.includes(project.status)) return;
  await tx.project.update({ where: { id: projectId }, data: { status: to } });
  await tx.projectHistory.create({
    data: {
      projectId,
      userId,
      field: "status",
      oldValue: project.status,
      newValue: to,
      note,
    },
  });
}
