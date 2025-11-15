-- Add new columns to Transaction table
ALTER TABLE "Transaction" 
ADD COLUMN IF NOT EXISTS "direction" TEXT,
ADD COLUMN IF NOT EXISTS "status" TEXT DEFAULT 'PENDING',
ADD COLUMN IF NOT EXISTS "productId" INTEGER,
ADD COLUMN IF NOT EXISTS "productName" TEXT,
ADD COLUMN IF NOT EXISTS "productCategory" TEXT,
ADD COLUMN IF NOT EXISTS "countryCode" TEXT,
ADD COLUMN IF NOT EXISTS "recipientEmail" TEXT,
ADD COLUMN IF NOT EXISTS "recipientPhone" TEXT,
ADD COLUMN IF NOT EXISTS "recipientName" TEXT,
ADD COLUMN IF NOT EXISTS "correlationId" TEXT,
ADD COLUMN IF NOT EXISTS "externalTransactionId" TEXT,
ADD COLUMN IF NOT EXISTS "metadata" JSONB,
ADD COLUMN IF NOT EXISTS "notes" TEXT,
ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Migrate existing data
-- Set direction based on type
UPDATE "Transaction" 
SET "direction" = CASE 
  WHEN "type" = 'Top-Up' THEN 'CREDIT'
  WHEN "type" IN ('Send', 'Topup') THEN 'DEBIT'
  ELSE 'DEBIT'
END
WHERE "direction" IS NULL;

-- Set status for existing transactions (assume they're all successful)
UPDATE "Transaction" 
SET "status" = 'SUCCESS'
WHERE "status" IS NULL;

-- Migrate giftCardId to productId
UPDATE "Transaction" 
SET "productId" = "giftCardId"
WHERE "giftCardId" IS NOT NULL AND "productId" IS NULL;

-- Migrate giftCardName to productName
UPDATE "Transaction" 
SET "productName" = "giftCardName"
WHERE "giftCardName" IS NOT NULL AND "productName" IS NULL;

-- Migrate recipient to recipientEmail or recipientPhone based on type
UPDATE "Transaction" 
SET "recipientEmail" = "recipient"
WHERE "type" = 'Send' AND "recipient" IS NOT NULL AND "recipientEmail" IS NULL;

UPDATE "Transaction" 
SET "recipientPhone" = "recipient"
WHERE "type" = 'Topup' AND "recipient" IS NOT NULL AND "recipientPhone" IS NULL;

-- Update type values to new format
UPDATE "Transaction" 
SET "type" = CASE 
  WHEN "type" = 'Top-Up' THEN 'WALLET_TOPUP'
  WHEN "type" = 'Send' THEN 'GIFT_CARD'
  WHEN "type" = 'Topup' THEN 'MOBILE_TOPUP'
  ELSE "type"
END;

-- Set productCategory based on type
UPDATE "Transaction" 
SET "productCategory" = CASE 
  WHEN "type" = 'GIFT_CARD' THEN 'Gift Card'
  WHEN "type" = 'MOBILE_TOPUP' THEN 'Mobile Topup'
  ELSE NULL
END
WHERE "productCategory" IS NULL;

-- Create indexes
CREATE INDEX IF NOT EXISTS "Transaction_merchantId_idx" ON "Transaction"("merchantId");
CREATE INDEX IF NOT EXISTS "Transaction_type_idx" ON "Transaction"("type");
CREATE INDEX IF NOT EXISTS "Transaction_status_idx" ON "Transaction"("status");
CREATE INDEX IF NOT EXISTS "Transaction_createdAt_idx" ON "Transaction"("createdAt");

