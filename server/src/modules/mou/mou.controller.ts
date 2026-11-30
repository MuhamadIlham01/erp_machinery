import type { NextFunction, Request, Response } from "express";
import { ok } from "../../lib/response";
import { AppError } from "../../lib/errors";
import { pageMeta } from "../../lib/pagination";
import { buildMouPdf } from "../pdf/mou.pdf";
import * as service from "./mou.service";
import * as registry from "./mou.registry.service";
import {
  mouBody,
  mouListQuery,
  mouStatusBody,
  registryBody,
  termsBody,
} from "./mou.schema";

// ============================================================
// RUTE BERSARANG: /projects/:id/mou (id = ID proyek)
// ============================================================

export async function getByProject(req: Request, res: Response) {
  ok(res, await service.getByProject(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(
    res,
    await service.create(
      String(req.params.id),
      mouBody.parse(req.body),
      req.user!,
    ),
    undefined,
    201,
  );
}

// ============================================================
// RUTE MOU: /mou/:id
// ============================================================

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(String(req.params.id), mouBody.parse(req.body)),
  );
}

export async function replaceTerms(req: Request, res: Response) {
  ok(
    res,
    await service.replaceTerms(
      String(req.params.id),
      termsBody.parse(req.body),
    ),
  );
}

export async function setStatus(req: Request, res: Response) {
  ok(
    res,
    await service.setStatus(
      String(req.params.id),
      mouStatusBody.parse(req.body),
      req.user!,
    ),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id), req.user!);
  ok(res, null);
}

export async function pdf(req: Request, res: Response) {
  const { buffer, filename } = await buildMouPdf(String(req.params.id));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.send(buffer);
}

// ============================================================
// REGISTRY / LIST
// ============================================================

export async function list(req: Request, res: Response) {
  const q = mouListQuery.parse(req.query);
  const { items, total } = await registry.list(q);
  ok(res, items, pageMeta(q, total));
}

export async function updateRegistry(req: Request, res: Response) {
  ok(
    res,
    await registry.updateRegistry(
      String(req.params.id),
      registryBody.parse(req.body),
    ),
  );
}

// ============================================================
// LAMPIRAN
// ============================================================

export async function uploadAttachment(req: Request, res: Response) {
  if (!req.file)
    throw new AppError(400, "File wajib dipilih", "VALIDATION_ERROR");
  ok(
    res,
    await registry.addAttachment(String(req.params.id), req.file, req.user!),
    undefined,
    201,
  );
}

export async function downloadAttachment(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const a = await registry.getAttachment(String(req.params.id));
  res.download(registry.filePath(a.storedName), a.fileName, (err) => {
    if (err && !res.headersSent)
      next(
        new AppError(404, "File tidak ditemukan di server", "FILE_MISSING"),
      );
  });
}

export async function removeAttachment(req: Request, res: Response) {
  await registry.removeAttachment(String(req.params.id), req.user!);
  ok(res, null);
}