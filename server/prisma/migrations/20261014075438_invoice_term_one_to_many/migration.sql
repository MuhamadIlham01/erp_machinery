-- DropIndex
DROP INDEX "Invoice_paymentTermId_key";

-- CreateIndex
CREATE INDEX "Invoice_paymentTermId_idx" ON "Invoice"("paymentTermId");
CREATE UNIQUE INDEX "Invoice_one_issued_per_term" ON "Invoice"("paymentTermId") WHERE "status" = 'ISSUED';