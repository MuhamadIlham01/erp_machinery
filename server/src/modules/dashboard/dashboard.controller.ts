import { Request, Response } from "express";
import { ok } from "../../lib/response";
import * as service from "./dashboard.service";

export async function get(req: Request, res: Response) {
  ok(res, await service.build(req.user!.role));
}