-- Migration 2: Set owner account to SUPER_ADMIN
-- This is a separate migration from ALTER TYPE above because PostgreSQL
-- requires the enum value to be committed before it can be used.
UPDATE "users"
SET "role" = 'SUPER_ADMIN'
WHERE "id" = 1
   OR "phone_number" = '+998888617667'
   OR "full_name" ILIKE '%Rayimbek%';
