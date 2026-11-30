import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { Inbox } from "lucide-react";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        {children}
      </table>
    </div>
  );
}

export function Th({
  className = "",
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={`whitespace-nowrap bg-gray-50 px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-gray-500 ${className}`}
      {...rest}
    />
  );
}

export function Td({
  className = "",
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={`px-4 py-3 align-top text-gray-700 ${className}`}
      {...rest}
    />
  );
}

type BodyProps = {
  loading: boolean;
  isEmpty: boolean;
  cols: number;
  emptyTitle?: string;
  emptyHint?: string;
  children: ReactNode;
};

export function TableBody({
  loading,
  isEmpty,
  cols,
  emptyTitle = "Belum ada data",
  emptyHint,
  children,
}: BodyProps) {
  if (loading) {
    return (
      <tbody className="divide-y divide-gray-100">
        {Array.from({ length: 5 }).map((_, r) => (
          <tr key={r}>
            {Array.from({ length: cols }).map((__, c) => (
              <td key={c} className="px-4 py-3">
                <div className="h-4 animate-pulse rounded bg-gray-100" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );
  }
  if (isEmpty) {
    return (
      <tbody>
        <tr>
          <td colSpan={cols} className="px-4 py-12 text-center">
            <Inbox className="mx-auto mb-2 text-gray-300" size={32} />
            <p className="text-sm font-medium text-gray-700">{emptyTitle}</p>
            {emptyHint && (
              <p className="mt-1 text-xs text-gray-500">{emptyHint}</p>
            )}
          </td>
        </tr>
      </tbody>
    );
  }
  return <tbody className="divide-y divide-gray-100">{children}</tbody>;
}
