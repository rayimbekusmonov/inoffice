/**
 * O'zbekiston vaqti (UTC+5, Toshkent) uchun vaqt va sana yordamchi funksiyalari.
 * Hosting provayder (Render, AWS va h.k.) UTC bo'yicha ishlaydi,
 * shuning uchun Toshkent vaqt mintaqasini (UTC+5) hisobga olish kerak.
 */

export const UZ_OFFSET_HOURS = 5;
export const UZ_OFFSET_MS = UZ_OFFSET_HOURS * 60 * 60 * 1000;

/**
 * Hozirgi O'zbekiston mahalliy vaqti bo'yicha "bugungi kun" (YYYY-MM-DD) boshini
 * Prisma `@db.Date` uchun UTC midnight Date ob'ekti sifatida qaytaradi.
 * 
 * Masalan: Toshkent vaqti 2026-09-15 00:15 bo'lsa (serverda UTC 2026-09-14 19:15):
 * Bu funksiya 2026-09-15T00:00:00.000Z ni qaytaradi.
 * PostgreSQL DATE ustuniga to'g'ri '2026-09-15' deb yoziladi.
 */
export function getTodayDateUz(now: Date = new Date()): Date {
  const uzTime = new Date(now.getTime() + UZ_OFFSET_MS);
  return new Date(
    Date.UTC(uzTime.getUTCFullYear(), uzTime.getUTCMonth(), uzTime.getUTCDate())
  );
}

/**
 * Berilgan sanaga (masalan bugungi kun: 2026-09-15) foydalanuvchining
 * ish vaqti (masalan 09:00 yoki 18:00) ni qo'shib, REAL UTC Date qaytaradi.
 * 
 * DB da timeOfDay 1970-01-01T09:00:00Z shaklida saqlanadi (09:00 Toshkent vaqti).
 * 09:00 Toshkent vaqti = 04:00 UTC.
 * Hisoblash: Date.UTC(2026, 8, 15, 9, 0, 0) - 5 soat = 2026-09-15T04:00:00Z.
 */
export function combineDateWithUzTime(date: Date, timeOfDay: Date): Date {
  const hours = timeOfDay.getUTCHours();
  const minutes = timeOfDay.getUTCMinutes();
  const seconds = timeOfDay.getUTCSeconds();

  const uzTimestamp = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    hours,
    minutes,
    seconds
  );

  return new Date(uzTimestamp - UZ_OFFSET_MS);
}

/**
 * Vaqtni "HH:mm" formatida string sifatida chiqaradi (Toshkent vaqti).
 * 
 * 1) Agar `@db.Time` ob'ekti berilsa (yil 1970 bo'lsa), Prisma uni UTC representationda (masalan 09:00Z)
 *    saqlaydi — bu holda uning UTC soati to'g'ridan-to'g'ri mahalliy vaqtni anglatadi.
 * 2) Agar real vaqt tamg'asi (timestamp, masalan earliestCheckIn yoki now) berilsa,
 *    u haqiqiy UTC vaqti hisoblanadi va Toshkent vaqtiga (+5 soat) o'giriladi.
 */
export function formatUzTime(time: Date): string {
  if (time.getUTCFullYear() === 1970) {
    const h = String(time.getUTCHours()).padStart(2, "0");
    const m = String(time.getUTCMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  }

  const uzTime = new Date(time.getTime() + UZ_OFFSET_MS);
  const h = String(uzTime.getUTCHours()).padStart(2, "0");
  const m = String(uzTime.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
