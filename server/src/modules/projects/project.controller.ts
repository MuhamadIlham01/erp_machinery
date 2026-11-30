import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import { pageMeta } from "../../lib/pagination";
import {
  projectBody,
  projectCreateBody,
  projectListQuery,
  statusBody,
} from "./project.schema";
import * as service from "./project.service";

export async function list(req: Request, res: Response) {
  const q = projectListQuery.parse(req.query);
  const { items, total } = await service.list(q, req.user!.role);
  ok(res, items, pageMeta(q, total));
}

export async function get(req: Request, res: Response) {
  ok(res, await service.getById(String(req.params.id), req.user!.role));
}

export async function history(req: Request, res: Response) {
  ok(res, await service.history(String(req.params.id), req.user!.role));
}

export async function create(req: Request, res: Response) {
  ok(
    res,
    await service.create(projectCreateBody.parse(req.body), req.user!),
    undefined,
    201,
  );
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(
      String(req.params.id),
      projectBody.parse(req.body),
      req.user!,
    ),
  );
}

export async function updateStatus(req: Request, res: Response) {
  ok(
    res,
    await service.updateStatus(
      String(req.params.id),
      statusBody.parse(req.body),
      req.user!,
    ),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id));
  ok(res, null);
}

export async function options(_req: Request, res: Response) {
  ok(res, await service.options());
}