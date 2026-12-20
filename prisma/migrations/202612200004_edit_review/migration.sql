-- Client edits wait for the owner's review (additive only).
-- AlterEnum
ALTER TYPE "EditRequestStatus" ADD VALUE 'submitted';
ALTER TYPE "EditRequestStatus" ADD VALUE 'rejected';

-- AlterTable
ALTER TABLE "ProposalEditRequest" ADD COLUMN "proposed" JSONB,
ADD COLUMN "submittedAt" TIMESTAMP(3);
