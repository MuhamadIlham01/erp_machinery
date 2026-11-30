-- AlterEnum
ALTER TYPE "MouStatus" ADD VALUE 'REVIEW';

-- AlterTable
ALTER TABLE "Mou" ADD COLUMN     "docNumber" TEXT,
ADD COLUMN     "driveUrl" TEXT;

-- CreateTable
CREATE TABLE "MouAttachment" (
    "id" TEXT NOT NULL,
    "mouId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploadedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MouAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MouAttachment_storedName_key" ON "MouAttachment"("storedName");

-- CreateIndex
CREATE INDEX "MouAttachment_mouId_idx" ON "MouAttachment"("mouId");

-- AddForeignKey
ALTER TABLE "MouAttachment" ADD CONSTRAINT "MouAttachment_mouId_fkey" FOREIGN KEY ("mouId") REFERENCES "Mou"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
