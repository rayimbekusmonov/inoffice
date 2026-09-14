-- AlterTable
ALTER TABLE "users" ALTER COLUMN "telegram_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN "invite_token" VARCHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "users_invite_token_key" ON "users"("invite_token");
