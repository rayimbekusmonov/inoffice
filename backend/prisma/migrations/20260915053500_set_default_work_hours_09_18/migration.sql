-- AlterTable: Set default work hours to standard 09:00 - 18:00
ALTER TABLE "users" ALTER COLUMN "work_start_time" SET DEFAULT '1970-01-01 09:00:00';
ALTER TABLE "users" ALTER COLUMN "work_end_time" SET DEFAULT '1970-01-01 18:00:00';

-- Update all existing users to standard Uzbekistan work hours 09:00 - 18:00
UPDATE "users"
SET "work_start_time" = '1970-01-01 09:00:00',
    "work_end_time"   = '1970-01-01 18:00:00';
