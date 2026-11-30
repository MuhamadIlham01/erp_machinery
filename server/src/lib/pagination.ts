import { z } from "zod";

export const baseListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

type Paging = { page: number; pageSize: number };

export const skipTake = (q: Paging) => ({
  skip: (q.page - 1) * q.pageSize,
  take: q.pageSize,
});

export const pageMeta = (q: Paging, total: number) => ({
  page: q.page,
  pageSize: q.pageSize,
  total,
  totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
});
