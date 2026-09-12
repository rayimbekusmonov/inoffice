import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Test uchun namunaviy ma'lumotlar.
 * DIQQAT: telegramId qiymatlari HAM taxminiy/placeholder.
 * Realga o'tganda buni admin panel orqali (POST /api/v1/admin/users)
 * yoki to'g'ridan-to'g'ri shu faylni tahrirlab, real Telegram ID lar bilan
 * almashtiring (Telegram ID ni @userinfobot orqali bilib olish mumkin).
 */
async function main() {
  const branch = await prisma.branch.upsert({
    where: { id: 1n },
    update: {},
    create: {
      id: 1n,
      name: "Bosh ofis (Toshkent)",
      latitude: 41.311081,
      longitude: 69.240562,
      radiusMeters: 50,
    },
  });

  await prisma.user.upsert({
    where: { telegramId: 100000001n },
    update: {},
    create: {
      telegramId: 100000001n, // PLACEHOLDER - real admin Telegram ID bilan almashtiring
      fullName: "Admin Aliyev",
      phoneNumber: "+998900000001",
      role: "ADMIN",
      branchId: branch.id,
    },
  });

  await prisma.user.upsert({
    where: { telegramId: 100000002n },
    update: {},
    create: {
      telegramId: 100000002n, // PLACEHOLDER - real xodim Telegram ID bilan almashtiring
      fullName: "Xodim Karimov",
      phoneNumber: "+998900000002",
      role: "EMPLOYEE",
      branchId: branch.id,
      workStartTime: new Date("1970-01-01T09:00:00Z"),
      workEndTime: new Date("1970-01-01T18:00:00Z"),
      gracePeriodMinutes: 10,
    },
  });

  console.log("✅ Seed muvaffaqiyatli yakunlandi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
