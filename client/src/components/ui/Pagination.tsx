import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PageMeta } from "../../api/client";

type Props = { meta: PageMeta | null; onPage: (page: number) => void };

export function Pagination({ meta, onPage }: Props) {
  if (!meta || meta.total === 0) return null;
  const btn =
    "rounded-md border border-gray-300 bg-white p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40";
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-gray-600">
      <span>
        {meta.total} data · Halaman {meta.page} dari {meta.totalPages}
      </span>
      <div className="flex gap-2">
        <button
          className={btn}
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          aria-label="Sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className={btn}
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          aria-label="Berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
