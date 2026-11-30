/*
  Warnings:

  - You are about to drop the column `logoUrl` on the `CompanySettings` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "CompanySettings" DROP COLUMN "logoUrl",
ADD COLUMN     "defaultDueDays" INTEGER NOT NULL DEFAULT 14,
ADD COLUMN     "defaultPpnRate" DECIMAL(5,2) NOT NULL DEFAULT 12,
ADD COLUMN     "logoFile" TEXT;
