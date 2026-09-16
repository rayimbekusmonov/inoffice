-- AlterTable
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "in_office_minutes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "away_minutes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "is_live_active" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "current_location_status" TEXT DEFAULT 'UNKNOWN';
ALTER TABLE "attendances" ADD COLUMN IF NOT EXISTS "last_location_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE IF NOT EXISTS "attendance_movements" (
    "id" BIGSERIAL NOT NULL,
    "attendance_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "event_type" TEXT NOT NULL,
    "recorded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "distance_meters" INTEGER,
    "duration_minutes" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_movements_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "attendance_movements" DROP CONSTRAINT IF EXISTS "attendance_movements_attendance_id_fkey";
ALTER TABLE "attendance_movements" ADD CONSTRAINT "attendance_movements_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_movements" DROP CONSTRAINT IF EXISTS "attendance_movements_user_id_fkey";
ALTER TABLE "attendance_movements" ADD CONSTRAINT "attendance_movements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
