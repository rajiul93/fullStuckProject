-- Social media leads for cold outreach (additive; nothing existing changes).
-- CreateEnum
CREATE TYPE "LeadPotential" AS ENUM ('high', 'medium', 'low');

-- CreateEnum
CREATE TYPE "OutreachStatus" AS ENUM ('new', 'messaged', 'replied', 'not_interested');

-- CreateTable
CREATE TABLE "SocialLead" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "niche" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'Facebook',
    "profileUrl" TEXT NOT NULL,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "followers" TEXT,
    "area" TEXT,
    "lastPost" TEXT,
    "note" TEXT,
    "potential" "LeadPotential" NOT NULL DEFAULT 'medium',
    "status" "OutreachStatus" NOT NULL DEFAULT 'new',
    "dealId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialLead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SocialLead_profileUrl_key" ON "SocialLead"("profileUrl");

-- CreateIndex
CREATE UNIQUE INDEX "SocialLead_dealId_key" ON "SocialLead"("dealId");

-- CreateIndex
CREATE INDEX "SocialLead_niche_status_idx" ON "SocialLead"("niche", "status");

-- AddForeignKey
ALTER TABLE "SocialLead" ADD CONSTRAINT "SocialLead_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
