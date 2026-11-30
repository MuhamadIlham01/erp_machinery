import fs from "fs";
import { Request, Response } from "express";
import { AppError } from "../../lib/errors";
import { ok } from "../../lib/response";
import { settingsBody } from "./settings.schema";
import * as service from "./settings.service";

export async function publicView(_req: Request, res: Response) {
  ok(res, await service.publicView());
}
export async function get(_req: Request, res: Response) {
  ok(res, await service.get());
}
export async function update(req: Request, res: Response) {
  ok(res, await service.update(settingsBody.parse(req.body)));
}
export async function getLogo(_req: Request, res: Response) {
  const p = await service.logoPath();
  if (!p || !fs.existsSync(p)) throw new AppError(404, "Logo belum diunggah", "NOT_FOUND");
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.sendFile(p);
}
export async function uploadLogo(req: Request, res: Response) {
  if (!req.file) throw new AppError(400, "File logo wajib dipilih", "VALIDATION_ERROR");
  await service.setLogo(req.file);
  ok(res, await service.publicView(), undefined, 201);
}
export async function removeLogo(_req: Request, res: Response) {
  await service.removeLogo();
  ok(res, await service.publicView());
}