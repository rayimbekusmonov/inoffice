-- AlterTable: Add work_start_time, work_end_time, grace_period_minutes to branches
ALTER TABLE "branches"
  ADD COLUMN IF NOT EXISTS "work_start_time" TIME NOT NULL DEFAULT '1970-01-01 09:00:00',
  ADD COLUMN IF NOT EXISTS "work_end_time" TIME NOT NULL DEFAULT '1970-01-01 18:00:00',
  ADD COLUMN IF NOT EXISTS "grace_period_minutes" INTEGER NOT NULL DEFAULT 10;
