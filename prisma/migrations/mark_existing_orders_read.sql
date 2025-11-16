-- Mark all existing orders as read by super admin
-- This ensures only NEW orders created after this migration will show as unread
UPDATE "Order" SET "readBySuperAdmin" = true WHERE "readBySuperAdmin" = false;

