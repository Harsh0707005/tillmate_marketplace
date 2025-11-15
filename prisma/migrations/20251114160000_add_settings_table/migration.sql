-- Create settings table
CREATE TABLE "Setting" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  
  CONSTRAINT "Setting_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Setting_key_key" UNIQUE ("key")
);

-- Create index for faster lookups
CREATE INDEX "Setting_key_idx" ON "Setting"("key");

-- Insert default digital page setting
INSERT INTO "Setting" ("id", "key", "value", "description", "createdAt", "updatedAt")
VALUES (gen_random_uuid(), 'digital_page_enabled', 'true', 'Controls whether the digital page is enabled', NOW(), NOW())
ON CONFLICT ("key") DO NOTHING;
