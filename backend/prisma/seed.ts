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
    where: { telegramId: 8079703247n },
    update: {},
    create: {
      telegramId: 8079703247n, // PLACEHOLDER - real admin Telegram ID bilan almashtiring
      fullName: "Usmonov Rayimbek",
      phoneNumber: "+998888617667",
      role: "ADMIN",
      branchId: branch.id,
    },
  });

  await prisma.user.upsert({
    where: { telegramId: 8668465768n },
    update: {},
    create: {
      telegramId: 8668465768n, // PLACEHOLDER - real xodim Telegram ID bilan almashtiring
      fullName: "Sharifov Temur",
      phoneNumber: "+998900979787",
      role: "EMPLOYEE",
      branchId: branch.id,
      workStartTime: new Date("1970-01-01T09:00:00Z"),
      workEndTime: new Date("1970-01-01T18:00:00Z"),
      gracePeriodMinutes: 10,
    },
  });

  // PostgreSQL sequence'larini sinxronizatsiya qilish (yangi filial/user qo'shishda ID takrorlanmasligi uchun)
  await prisma.$executeRawUnsafe(
    "SELECT setval(pg_get_serial_sequence('\"branches\"', 'id'), COALESCE(MAX(id), 1)) FROM \"branches\";"
  );
  await prisma.$executeRawUnsafe(
    "SELECT setval(pg_get_serial_sequence('\"users\"', 'id'), COALESCE(MAX(id), 1)) FROM \"users\";"
  );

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
