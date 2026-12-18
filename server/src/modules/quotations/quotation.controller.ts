import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import { quotationBody, quotationStatusBody } from "./quotation.schema";
import * as service from "./quotation.service";
import { buildQuotationPdf } from "../pdf/quotation.pdf";

// Catatan: untuk rute bersarang /projects/:id/quotations, `id` adalah ID proyek.
export async function listByProject(req: Request, res: Response) {
  ok(res, await service.listByProject(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(
    res,
    await service.create(
      String(req.params.id),
      quotationBody.parse(req.body),
      req.user!,
    ),
    undefined,
    201,
  );
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await service.update(
      String(req.params.id),
      quotationBody.parse(req.body),
      req.user!,
    ),
  );
}

export async function setStatus(req: Request, res: Response) {
  ok(
    res,
    await service.setStatus(
      String(req.params.id),
      quotationStatusBody.parse(req.body).status,
      req.user!,
    ),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(String(req.params.id), req.user!);
  ok(res, null);
}
export async function pdf(req: Request, res: Response) {
  const { buffer, filename } = await buildQuotationPdf(String(req.params.id));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.send(buffer);
}