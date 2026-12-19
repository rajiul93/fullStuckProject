-- Clients: leads, deals, timeline notes and proposals (additive; Media gets an optional dealId).
-- CreateEnum
CREATE TYPE "DealStatus" AS ENUM ('lead', 'contacted', 'proposal', 'confirmed', 'in_progress', 'delivered', 'cancelled');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('BDT', 'USD');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('draft', 'sent', 'accepted', 'declined');

-- AlterTable
ALTER TABLE "Media" ADD COLUMN     "dealId" TEXT;

-- CreateTable
CREATE TABLE "Deal" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientEmail" TEXT,
    "clientPhone" TEXT,
    "company" TEXT,
    "source" TEXT,
    "budget" TEXT,
    "summary" TEXT,
    "status" "DealStatus" NOT NULL DEFAULT 'lead',
    "cancelReason" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Deal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DealNote" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DealNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "price" DECIMAL(12,2),
    "currency" "Currency" NOT NULL DEFAULT 'BDT',
    "advancePercent" INTEGER,
    "deadline" DATE,
    "status" "ProposalStatus" NOT NULL DEFAULT 'draft',
    "content" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Deal_status_sortOrder_idx" ON "Deal"("status", "sortOrder");

-- CreateIndex
CREATE INDEX "DealNote_dealId_createdAt_idx" ON "DealNote"("dealId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_dealId_key" ON "Proposal"("dealId");

-- CreateIndex
CREATE INDEX "Media_dealId_idx" ON "Media"("dealId");

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealNote" ADD CONSTRAINT "DealNote_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

