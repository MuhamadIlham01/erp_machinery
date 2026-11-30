import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import { pageMeta } from "../../lib/pagination";
import { paymentBody } from "../invoices/invoice.schema";
import { expenseBody, expenseListQuery } from "./expense.schema";
import * as service from "./expense.service";

export async function list(req: Request, res: Response) {
  const q = expenseListQuery.parse(req.query);
  const { items, total } = await service.list(q);
  ok(res, items, pageMeta(q, total));
}

export async function get(req: Request, res: Response) {
  ok(res, await service.get(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(res, await service.create(expenseBody.parse(req.body)), undefined, 201);
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(String(req.params.id), expenseBody.parse(req.body))
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id));
  ok(res, null);
}

export async function recordPayment(req: Request, res: Response) {
  ok(
    res,
    await service.recordPayment(
      String(req.params.id),
      paymentBody.parse(req.body)
    ),
    undefined,
    201
  );
}

export async function removePayment(req: Request, res: Response) {
  await service.removePayment(String(req.params.id));
  ok(res, null);
}