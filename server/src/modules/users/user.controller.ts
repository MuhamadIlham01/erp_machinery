import type { Request, Response } from "express";
import { z } from "zod";
import { ok } from "../../lib/response";
import {
  resetPasswordBody,
  userCreateBody,
  userUpdateBody,
} from "./user.schema";
import * as service from "./user.service";

export async function list(req: Request, res: Response) {
  const { search } = z
    .object({ search: z.string().trim().optional() })
    .parse(req.query);
  ok(res, await service.list(search));
}

export async function create(req: Request, res: Response) {
  ok(res, await service.create(userCreateBody.parse(req.body)), undefined, 201);
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(
      String(req.params.id),
      userUpdateBody.parse(req.body),
      req.user!,
    ),
  );
}

export async function resetPassword(req: Request, res: Response) {
  await service.resetPassword(
    String(req.params.id),
    resetPasswordBody.parse(req.body).newPassword,
    req.user!,
  );
  ok(res, null);
}