import type { ReactNode } from "react";

type Props = { title: string; description?: string; action?: ReactNode };

export function PageHeader({ title, description, action }: Props) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        {description && (
          <p className="mt-0.5 text-sm text-gray-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
