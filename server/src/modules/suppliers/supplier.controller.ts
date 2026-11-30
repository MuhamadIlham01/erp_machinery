import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import { pageMeta } from "../../lib/pagination";
import { supplierBody, supplierListQuery } from "./supplier.schema";
import * as service from "./supplier.service";

export async function list(req: Request, res: Response) {
  const q = supplierListQuery.parse(req.query);
  const { items, total } = await service.list(q);
  ok(res, items, pageMeta(q, total));
}

export async function options(_req: Request, res: Response) {
  ok(res, await service.options());
}

export async function get(req: Request, res: Response) {
  ok(res, await service.getById(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(res, await service.create(supplierBody.parse(req.body)), undefined, 201);
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(String(req.params.id), supplierBody.parse(req.body)),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id));
  ok(res, null);
}
