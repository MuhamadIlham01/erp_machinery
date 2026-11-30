-- AlterTable
ALTER TABLE "CompanySettings" ADD COLUMN     "legalAddress" TEXT,
ADD COLUMN     "signerName" TEXT,
ADD COLUMN     "signerTitle" TEXT;

-- AlterTable
ALTER TABLE "Mou" ADD COLUMN     "clientSignerName" TEXT,
ADD COLUMN     "clientSignerTitle" TEXT,
ADD COLUMN     "deliveryEstimate" TEXT,
ADD COLUMN     "disputeForum" TEXT,
ADD COLUMN     "installationAddress" TEXT,
ADD COLUMN     "itemQty" TEXT,
ADD COLUMN     "itemType" TEXT,
ADD COLUMN     "signingPlace" TEXT,
ADD COLUMN     "specs" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "subject" TEXT NOT NULL DEFAULT 'MESIN CNC',
ADD COLUMN     "timing" TEXT,
ADD COLUMN     "validityDays" INTEGER,
ADD COLUMN     "warrantyPeriod" TEXT;
