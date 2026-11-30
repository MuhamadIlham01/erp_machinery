import { Request, Response } from "express";
import { ok } from "../../lib/response";
import { pageMeta } from "../../lib/pagination";
import { financeInvoiceQuery } from "./finance.schema";
import * as service from "./finance.service";

export async function listInvoices(req: Request, res: Response) {
  const q = financeInvoiceQuery.parse(req.query);
  const { items, total } = await service.listInvoices(q);
  ok(res, items, pageMeta(q, total));
}
export async function summary(req: Request, res: Response) {
  ok(res, await service.summary(req.user!.role));
}