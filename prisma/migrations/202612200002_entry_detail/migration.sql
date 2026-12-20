-- Money book: keep what was typed for a sum ("fish 30 + egg 40") next to its amount (additive).
ALTER TABLE "FinanceEntry" ADD COLUMN IF NOT EXISTS "detail" TEXT;
