import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import { pageMeta } from "../../lib/pagination";
import { customerBody, customerListQuery } from "./customer.schema";
import * as service from "./customer.service";

export async function list(req: Request, res: Response) {
  const q = customerListQuery.parse(req.query);
  const { items, total } = await service.list(q);
  ok(res, items, pageMeta(q, total));
}

export async function options(_req: Request, res: Response) {
  ok(res, await service.options());
}

export async function industries(_req: Request, res: Response) {
  ok(res, await service.industries());
}

export async function get(req: Request, res: Response) {
  ok(res, await service.getById(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(res, await service.create(customerBody.parse(req.body)), undefined, 201);
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(String(req.params.id), customerBody.parse(req.body)),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id));
  ok(res, null);
}
