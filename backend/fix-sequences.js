require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Fixing sequences...");
  const res1 = await prisma.$executeRawUnsafe(
    "SELECT setval(pg_get_serial_sequence('\"branches\"', 'id'), COALESCE(MAX(id), 1)) FROM \"branches\";"
  );
  const res2 = await prisma.$executeRawUnsafe(
    "SELECT setval(pg_get_serial_sequence('\"users\"', 'id'), COALESCE(MAX(id), 1)) FROM \"users\";"
  );
  console.log("✅ Sequences fixed successfully!");
}

main()
  .catch((e) => {
    console.error("Error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
