import { prisma } from "../config/prisma";
import { haversineDistanceMeters } from "../utils/haversine";
import { saveSelfie } from "./storage.service";
import { AttendanceStatus } from "@prisma/client";

export class CheckInError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * O'zbekiston vaqti (UTC+5) bo'yicha bugungi kunning boshini UTC da qaytaradi.
 * Masalan: O'zbekiston 23:30 → UTC 18:30 → bugun hisoblanadi (emas ertaga).
 */
function startOfTodayInTimezone(offsetHours = 5): Date {
  const now = new Date();
  // Mahalliy vaqtni UTC offset bilan hisoblash
  const localMs = now.getTime() + offsetHours * 60 * 60 * 1000;
  const local = new Date(localMs);
  // Mahalliy kun boshini UTC ga qaytarish
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
    - offsetHours * 60 * 60 * 1000
  );
}

/** TIME ustunini (1970-01-01 asosli DateTime) bugungi sana bilan birlashtiradi */
function combineDateWithTimeOfDay(date: Date, timeOfDay: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      timeOfDay.getUTCHours(),
      timeOfDay.getUTCMinutes(),
      timeOfDay.getUTCSeconds()
    )
  );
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

  const today = startOfTodayInTimezone(5);
  const now = new Date();

  // Ish vaqti tugagandan keyin check-in rad etiladi
  const workEnd = combineDateWithTimeOfDay(today, user.workEndTime);
  if (now.getTime() > workEnd.getTime()) {
    const endTimeStr = user.workEndTime.toISOString().slice(11, 16);
    throw new CheckInError(
      `Ish vaqti (${endTimeStr} UTC) tugagan — bugungi davomat uchun check-in imkonsiz`,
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

  // now allaqachon yuqorida aniqlanilgan

  // 4.2 (6): status belgilash
  const workStart = combineDateWithTimeOfDay(today, user.workStartTime);
  const deadline = new Date(workStart.getTime() + user.gracePeriodMinutes * 60_000);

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

  return attendance;
}

export async function performCheckOut(userId: bigint) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new CheckInError("Foydalanuvchi topilmadi", 404);

  const today = startOfTodayUTC();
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
  const workEnd = combineDateWithTimeOfDay(today, user.workEndTime);
  let status = attendance.status;
  if (now.getTime() < workEnd.getTime() && status !== AttendanceStatus.LATE) {
    status = AttendanceStatus.EARLY_LEAVE;
  } else if (now.getTime() < workEnd.getTime() && status === AttendanceStatus.LATE) {
    // Ham kech kelgan, ham erta ketgan holat - LATE statusini saqlab qolamiz,
    // lekin bu holatni admin hisobotida late_minutes orqali ko'rish mumkin.
    status = AttendanceStatus.LATE;
  }

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      checkOutTime: now,
      workedMinutes,
      status,
    },
  });

  return updated;
}

export async function getMySummary(userId: bigint, month: number, year: number) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const records = await prisma.attendance.findMany({
    where: {
      userId,
      attendanceDate: { gte: start, lt: end },
    },
    orderBy: { attendanceDate: "asc" },
  });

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
  };
}
