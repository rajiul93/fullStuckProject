-- Blog drafts: every post there is now stays published; a draft that was never published has no date.
-- AlterTable
ALTER TABLE "BlogPost" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "publishedAt" DROP NOT NULL,
ALTER COLUMN "publishedAt" DROP DEFAULT;
