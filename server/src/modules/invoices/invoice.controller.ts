import type { Request, Response } from "express";
import { ok } from "../../lib/response";
import {
  fakturBody,
  invoiceCreateBody,
  invoiceUpdateBody,
  paymentBody,
  voidBody,
} from "./invoice.schema";
import * as faktur from "./faktur.service";
import * as invoices from "./invoice.service";
import * as payments from "./payment.service";
import { buildInvoicePdf } from "../pdf/invoice.pdf";

// Untuk rute bersarang /projects/:id/invoices, `id` adalah ID proyek.
export async function listByProject(req: Request, res: Response) {
  ok(res, await invoices.listByProject(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  ok(
    res,
    await invoices.create(
      String(req.params.id),
      invoiceCreateBody.parse(req.body),
      req.user!,
    ),
    undefined,
    201,
  );
}

export async function update(req: Request, res: Response) {
  ok(
    res,
    await invoices.update(
      String(req.params.id),
      invoiceUpdateBody.parse(req.body),
    ),
  );
}

export async function voidInvoice(req: Request, res: Response) {
  ok(
    res,
    await invoices.voidInvoice(
      String(req.params.id),
      voidBody.parse(req.body).reason,
      req.user!,
    ),
  );
}

export async function recordPayment(req: Request, res: Response) {
  ok(
    res,
    await payments.record(
      String(req.params.id),
      paymentBody.parse(req.body),
      req.user!,
    ),
    undefined,
    201,
  );
}

export async function removePayment(req: Request, res: Response) {
  await payments.remove(String(req.params.id), req.user!);
  ok(res, null);
}

export async function createFaktur(req: Request, res: Response) {
  ok(
    res,
    await faktur.create(
      String(req.params.id),
      fakturBody.parse(req.body),
      req.user!,
    ),
    undefined,
    201,
  );
}

export async function removeFaktur(req: Request, res: Response) {
  await faktur.remove(String(req.params.id), req.user!);
  ok(res, null);
}
export async function pdf(req: Request, res: Response) {
  const { buffer, filename } = await buildInvoicePdf(String(req.params.id));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
  res.send(buffer);
}