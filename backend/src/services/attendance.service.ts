import { prisma } from "../config/prisma";
import { haversineDistanceMeters } from "../utils/haversine";
import { saveSelfie } from "./storage.service";
import { AttendanceStatus } from "@prisma/client";
import {
  getTodayDateUz,
  combineDateWithUzTime,
  formatUzTime,
} from "../utils/timezone";
import { sendTelegramMessage } from "./telegramBot.service";

export class CheckInError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

interface CheckInParams {
  userId: bigint;
  latitude: number;
  longitude: number;
  selfieBuffer: Buffer;
  selfieOriginalName: string;
}

export async function performCheckIn(params: CheckInParams) {
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    include: { branch: true },
  });

  if (!user) throw new CheckInError("Foydalanuvchi topilmadi", 404);
  if (!user.isActive) throw new CheckInError("Foydalanuvchi faol emas", 403);
  if (!user.branch) {
    throw new CheckInError("Sizga hali filial biriktirilmagan", 400);
  }

  // 4.2 (3): Haversine formulasi orqali masofani hisoblash
  const distance = haversineDistanceMeters(
    params.latitude,
    params.longitude,
    Number(user.branch.latitude),
    Number(user.branch.longitude)
  );

  // 4.2 (4): radiusdan katta bo'lsa rad etiladi
  if (distance > user.branch.radiusMeters) {
    throw new CheckInError(
      `Filial radiusidan tashqaridasiz (masofa: ${Math.round(distance)}m, ruxsat etilgan: ${user.branch.radiusMeters}m)`,
      400
    );
  }

  const today = getTodayDateUz();
  const now = new Date();

  // Bugun tasdiqlangan ta'tilda/dam olishda bo'lsa check-in qila olmaydi
  const approvedLeave = await prisma.leaveRequest.findFirst({
    where: {
      userId: user.id,
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today },
    },
  });
  if (approvedLeave) {
    throw new CheckInError(
      "Siz bugun rasmiy ta'tildasiz (dam olishdasiz). Bugun davomat qilish talab etilmaydi",
      400
    );
  }

  // Filialga xos ish vaqti yoki xodimning shaxsiy ish vaqti
  const effectiveWorkStartTime = user.branch?.workStartTime || user.workStartTime;
  const effectiveWorkEndTime = user.branch?.workEndTime || user.workEndTime;
  const effectiveGracePeriod = user.branch?.gracePeriodMinutes ?? user.gracePeriodMinutes ?? 10;

  // Ish vaqti chegaralarini Toshkent vaqti bo'yicha hisoblash
  const workStart = combineDateWithUzTime(today, effectiveWorkStartTime);
  const workEnd = combineDateWithUzTime(today, effectiveWorkEndTime);

  // Ish boshlanishidan 1 soat oldindan ertaga check-in qilishga ruxsat yo'q (masalan soat 09:00 da boshlansa 08:00 dan ochiladi)
  const earliestCheckIn = new Date(workStart.getTime() - 1 * 60 * 60 * 1000);
  if (now.getTime() < earliestCheckIn.getTime()) {
    const startStr = formatUzTime(effectiveWorkStartTime);
    throw new CheckInError(
      `Bugungi ish kuni hali boshlanmagan (ish vaqti: ${startStr}). Check-in soat ${formatUzTime(earliestCheckIn)} dan ochiladi`,
      400
    );
  }

  // Ish vaqti tugagandan keyin check-in rad etiladi
  if (now.getTime() > workEnd.getTime()) {
    const endTimeStr = formatUzTime(effectiveWorkEndTime);
    throw new CheckInError(
      `Bugungi ish vaqti (${endTimeStr}) tugagan — check-in qilish imkonsiz`,
      400
    );
  }

  const existing = await prisma.attendance.findUnique({
    where: { uq_user_attendance_date: { userId: user.id, attendanceDate: today } },
  });

  if (existing && existing.checkInTime) {
    throw new CheckInError("Siz bugun allaqachon check-in qilgansiz", 400);
  }

  // 4.2 (5): selfie yuklash
  const selfieUrl = await saveSelfie(
    params.selfieBuffer,
    params.selfieOriginalName,
    user.id.toString()
  );

  // 4.2 (6): status belgilash
  const deadline = new Date(workStart.getTime() + effectiveGracePeriod * 60_000);

  let status: AttendanceStatus = AttendanceStatus.ON_TIME;
  let lateMinutes = 0;

  if (now.getTime() > deadline.getTime()) {
    status = AttendanceStatus.LATE;
    lateMinutes = Math.max(
      0,
      Math.round((now.getTime() - workStart.getTime()) / 60_000)
    );
  }

  const attendance = existing
    ? await prisma.attendance.update({
        where: { id: existing.id },
        data: {
          checkInTime: now,
          checkInLat: params.latitude,
          checkInLong: params.longitude,
          selfieUrl,
          status,
          lateMinutes,
          branchId: user.branchId,
        },
      })
    : await prisma.attendance.create({
        data: {
          userId: user.id,
          branchId: user.branchId,
          attendanceDate: today,
          checkInTime: now,
          checkInLat: params.latitude,
          checkInLong: params.longitude,
          selfieUrl,
          status,
          lateMinutes,
        },
      });

  if (user.telegramId) {
    sendTelegramMessage(
      user.telegramId.toString(),
      "✅ <b>Check-in muvaffaqiyatli amalga oshirildi!</b>\n\n" +
      "📍 Iltimos, pastdagi klip 📎 (yoki xabarlar menyusi) orqali <b>8 soatlik Jonli Lokatsiyangizni</b> ushbu botga ulashing. Bu ish kuni davomida ofisda ekanligingizni fonda tasdiqlab turadi."
    ).catch(() => {});
  }

  return attendance;
}

export async function performCheckOut(userId: bigint) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new CheckInError("Foydalanuvchi topilmadi", 404);

  const today = getTodayDateUz();
  const attendance = await prisma.attendance.findUnique({
    where: { uq_user_attendance_date: { userId, attendanceDate: today } },
  });

  if (!attendance || !attendance.checkInTime) {
    throw new CheckInError("Siz hali bugun check-in qilmagansiz", 400);
  }
  if (attendance.checkOutTime) {
    throw new CheckInError("Siz bugun allaqachon check-out qilgansiz", 400);
  }

  const now = new Date();
  const workedMinutes = Math.max(
    0,
    Math.round((now.getTime() - attendance.checkInTime.getTime()) / 60_000)
  );

  // 4.3: agar ish vaqti tugashidan oldin ketsa -> EARLY_LEAVE
  const workEnd = combineDateWithUzTime(today, user.workEndTime);
  let status = attendance.status;
  if (now.getTime() < workEnd.getTime() && status !== AttendanceStatus.LATE) {
    status = AttendanceStatus.EARLY_LEAVE;
  } else if (now.getTime() < workEnd.getTime() && status === AttendanceStatus.LATE) {
    // Ham kech kelgan, ham erta ketgan holat - LATE statusini saqlab qolamiz
    status = AttendanceStatus.LATE;
  }

  const inOfficeMinutes = Math.max(0, workedMinutes - attendance.awayMinutes);

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      checkOutTime: now,
      workedMinutes,
      inOfficeMinutes,
      isLiveActive: false,
      currentLocationStatus: "CHECKED_OUT",
      status,
    },
  });

  if (user.telegramId) {
    sendTelegramMessage(
      user.telegramId.toString(),
      `👋 <b>Ish kuningiz yakunlandi (Check-out)!</b>\n\n` +
      `⏱ Jami ishlagan vaqtingiz: ${Math.floor(workedMinutes / 60)}s ${workedMinutes % 60}d\n` +
      `🏢 Ofisda bo'lgan vaqt: ${Math.floor(inOfficeMinutes / 60)}s ${inOfficeMinutes % 60}d\n` +
      `🚶 Ofisdan tashqarida bo'lgan vaqt: ${Math.floor(attendance.awayMinutes / 60)}s ${attendance.awayMinutes % 60}d\n\n` +
      `Xayr, salomat bo'ling!`
    ).catch(() => {});
  }

  return updated;
}

export async function getMySummary(userId: bigint, month: number, year: number) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const today = getTodayDateUz();
  const [records, approvedLeaveToday, approvedLeavesInMonth] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        userId,
        attendanceDate: { gte: start, lt: end },
      },
      orderBy: { attendanceDate: "asc" },
    }),
    prisma.leaveRequest.findFirst({
      where: {
        userId,
        status: "APPROVED",
        startDate: { lte: today },
        endDate: { gte: today },
      },
    }),
    prisma.leaveRequest.findMany({
      where: {
        userId,
        status: "APPROVED",
        startDate: { lt: end },
        endDate: { gte: start },
      },
      orderBy: { startDate: "asc" },
    }),
  ]);

  const totalLateMinutes = records.reduce((sum, r) => sum + r.lateMinutes, 0);
  const totalWorkedMinutes = records.reduce((sum, r) => sum + r.workedMinutes, 0);
  const onTimeDays = records.filter((r) => r.status === "ON_TIME").length;
  const lateDays = records.filter((r) => r.status === "LATE").length;
  const absentDays = records.filter((r) => r.status === "ABSENT").length;

  return {
    month,
    year,
    days: records.map((r) => ({
      id: r.id.toString(),
      attendanceDate: r.attendanceDate,
      checkInTime: r.checkInTime,
      checkOutTime: r.checkOutTime,
      status: r.status,
      lateMinutes: r.lateMinutes,
      workedMinutes: r.workedMinutes,
      inOfficeMinutes: r.inOfficeMinutes,
      awayMinutes: r.awayMinutes,
      isLiveActive: r.isLiveActive,
      currentLocationStatus: r.currentLocationStatus,
      lastLocationAt: r.lastLocationAt,
      selfieUrl: r.selfieUrl,
    })),
    totals: {
      totalLateMinutes,
      totalWorkedMinutes,
      totalWorkedHours: Math.round((totalWorkedMinutes / 60) * 10) / 10,
      onTimeDays,
      lateDays,
      absentDays,
    },
    approvedLeaveToday: approvedLeaveToday
      ? {
          id: approvedLeaveToday.id.toString(),
          requestType: approvedLeaveToday.requestType,
          startDate: approvedLeaveToday.startDate,
          endDate: approvedLeaveToday.endDate,
          reason: approvedLeaveToday.reason,
        }
      : null,
    approvedLeaves: approvedLeavesInMonth.map((l) => ({
      id: l.id.toString(),
      requestType: l.requestType,
      startDate: l.startDate,
      endDate: l.endDate,
      reason: l.reason,
    })),
  };
}
