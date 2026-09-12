import cron from "node-cron";
import { prisma } from "../config/prisma";
import { env } from "../config/env";

function startOfTodayUTC(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/**
 * TT 4.4: Avtomatik hisob-kitob (Cron Job)
 * Har kuni ish kuni yakunlangach (default 23:59, server vaqti bo'yicha):
 * O'sha kuni umuman check-in qilmagan va ruxsat olinmagan (approved leave)
 * xodimlarga avtomatik ravishda ABSENT (Kelmadi) yozuvi ochiladi.
 */
export async function markAbsentEmployees() {
  const today = startOfTodayUTC();

  const activeEmployees = await prisma.user.findMany({
    where: { isActive: true, role: "EMPLOYEE" },
  });

  const approvedLeaveToday = await prisma.leaveRequest.findMany({
    where: {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today },
    },
    select: { userId: true },
  });
  const onLeaveUserIds = new Set(approvedLeaveToday.map((l) => l.userId.toString()));

  const existingAttendances = await prisma.attendance.findMany({
    where: { attendanceDate: today },
    select: { userId: true },
  });
  const alreadyRecordedUserIds = new Set(
    existingAttendances.map((a) => a.userId.toString())
  );

  let markedCount = 0;
  let onLeaveCount = 0;

  for (const user of activeEmployees) {
    const uid = user.id.toString();
    if (alreadyRecordedUserIds.has(uid)) continue;

    if (onLeaveUserIds.has(uid)) {
      await prisma.attendance.create({
        data: {
          userId: user.id,
          branchId: user.branchId,
          attendanceDate: today,
          status: "ON_LEAVE",
        },
      });
      onLeaveCount++;
      continue;
    }

    await prisma.attendance.create({
      data: {
        userId: user.id,
        branchId: user.branchId,
        attendanceDate: today,
        status: "ABSENT",
      },
    });
    markedCount++;
  }

  // eslint-disable-next-line no-console
  console.log(
    `[CRON] Kunlik davomat yakunlandi: ${markedCount} ta ABSENT, ${onLeaveCount} ta ON_LEAVE yozildi.`
  );
}

export function scheduleAbsentCron() {
  cron.schedule(env.absentCronExpression, () => {
    markAbsentEmployees().catch((err) => {
      console.error("[CRON] ABSENT belgilashda xatolik:", err);
    });
  });
  // eslint-disable-next-line no-console
  console.log(
    `[CRON] Kunlik ABSENT tekshiruvi jadval bo'yicha rejalashtirildi: "${env.absentCronExpression}"`
  );
}
