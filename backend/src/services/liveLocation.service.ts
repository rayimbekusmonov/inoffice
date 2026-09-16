import { prisma } from "../config/prisma";
import { haversineDistanceMeters } from "../utils/haversine";
import { getTodayDateUz, formatUzTime } from "../utils/timezone";
import { sendTelegramMessage } from "./telegramBot.service";

interface LiveLocationParams {
  telegramId: bigint;
  latitude: number;
  longitude: number;
  livePeriod?: number;
  isStop?: boolean;
}

export async function handleLiveLocationUpdate(params: LiveLocationParams) {
  const { telegramId, latitude, longitude, isStop } = params;

  // 1. Foydalanuvchi va filialni aniqlash
  const user = await prisma.user.findUnique({
    where: { telegramId },
    include: { branch: true },
  });

  if (!user || !user.isActive) {
    return;
  }

  const tgIdStr = telegramId.toString();

  if (!user.branch) {
    await sendTelegramMessage(
      tgIdStr,
      "⚠️ Sizga filial biriktirilmagan. Iltimos, administratoringizga murojaat qiling."
    );
    return;
  }

  // 2. Bugungi davomatni topish
  const today = getTodayDateUz();
  const attendance = await prisma.attendance.findUnique({
    where: { uq_user_attendance_date: { userId: user.id, attendanceDate: today } },
  });

  // Agar xodim hali check-in qilmagan bo'lsa
  if (!attendance || !attendance.checkInTime) {
    await sendTelegramMessage(
      tgIdStr,
      "⚠️ <b>Diqqat:</b> Siz hali bugun tizimda Check-in qilmadingiz!\n\nIltimos, avval InOffice ilovasiga kirib, selfi bilan Check-in qiling. Shundan so'ng jonli lokatsiyangiz qabul qilinadi."
    );
    return;
  }

  // Agar xodim allaqachon ishni yakunlagan bo'lsa (Check-out)
  if (attendance.checkOutTime) {
    if (attendance.isLiveActive) {
      await prisma.attendance.update({
        where: { id: attendance.id },
        data: { isLiveActive: false, currentLocationStatus: "CHECKED_OUT" },
      });
    }
    return;
  }

  const now = new Date();

  // 3. Agar foydalanuvchi jonli lokatsiyani to'xtatgan bo'lsa (Stop sharing)
  if (isStop) {
    await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        isLiveActive: false,
        currentLocationStatus: "STOPPED",
      },
    });

    await prisma.attendanceMovement.create({
      data: {
        attendanceId: attendance.id,
        userId: user.id,
        eventType: "STOPPED",
        recordedAt: now,
        latitude,
        longitude,
      },
    });

    await sendTelegramMessage(
      tgIdStr,
      "⚠️ <b>Diqqat!</b> Jonli lokatsiya uzatish to'xtatildi.\n\nIltimos, ish vaqti tugaguniga qadar lokatsiyani qayta yoqing, aks holda bu vaqt ish joyida bo'lmagan deb hisoblanadi."
    );
    return;
  }

  // 4. Filial bilan masofani hisoblash (Haversine)
  const distance = haversineDistanceMeters(
    latitude,
    longitude,
    Number(user.branch.latitude),
    Number(user.branch.longitude)
  );

  // Bino ichidagi GPS driftini hisobga olgan holda chegara: branch.radiusMeters (kamida 60 metr)
  const threshold = Math.max(user.branch.radiusMeters, 60);
  const isInside = distance <= threshold;
  const currentStatus = attendance.currentLocationStatus || "UNKNOWN";

  // --- HOLAT 1: Ofisga qaytib kirdi (ilgari tashqarida yoki to'xtatilgan edi) ---
  if (isInside && (currentStatus === "OUT_OF_OFFICE" || currentStatus === "STOPPED" || currentStatus === "UNKNOWN")) {
    let durationMinutes = 0;

    // Oxirgi EXIT harakatini topish
    const lastExit = await prisma.attendanceMovement.findFirst({
      where: {
        attendanceId: attendance.id,
        eventType: { in: ["EXIT", "STOPPED"] },
      },
      orderBy: { recordedAt: "desc" },
    });

    if (lastExit) {
      durationMinutes = Math.max(1, Math.round((now.getTime() - lastExit.recordedAt.getTime()) / 60000));
    }

    const updatedAway = attendance.awayMinutes + durationMinutes;

    await prisma.attendanceMovement.create({
      data: {
        attendanceId: attendance.id,
        userId: user.id,
        eventType: "RETURN",
        recordedAt: now,
        latitude,
        longitude,
        distanceMeters: Math.round(distance),
        durationMinutes,
      },
    });

    await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        isLiveActive: true,
        currentLocationStatus: "IN_OFFICE",
        lastLocationAt: now,
        awayMinutes: updatedAway,
      },
    });

    const durationText = durationMinutes > 0 ? ` (Tashqarida bo'lgan vaqt: ${durationMinutes} daqiqa)` : "";
    await sendTelegramMessage(
      tgIdStr,
      `✅ <b>Ofisga qaytdingiz!</b>${durationText}\n\n📍 Filialdan masofa: ${Math.round(distance)}m\nVaqt: ${formatUzTime(now)}.`
    );
    return;
  }

  // --- HOLAT 2: Ofisdan chiqib ketdi (ilgari ofisda edi) ---
  if (!isInside && (currentStatus === "IN_OFFICE" || currentStatus === "UNKNOWN")) {
    await prisma.attendanceMovement.create({
      data: {
        attendanceId: attendance.id,
        userId: user.id,
        eventType: "EXIT",
        recordedAt: now,
        latitude,
        longitude,
        distanceMeters: Math.round(distance),
      },
    });

    await prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        isLiveActive: true,
        currentLocationStatus: "OUT_OF_OFFICE",
        lastLocationAt: now,
      },
    });

    await sendTelegramMessage(
      tgIdStr,
      `⚠️ <b>Diqqat!</b> Siz ofis hududidan chiqdingiz.\n\n📍 Masofa: ${Math.round(distance)}m (ruxsat etilgan: ${user.branch.radiusMeters}m).\nChiqish vaqti qayd etildi: ${formatUzTime(now)}. Iltimos, ish joyingizga qayting.`
    );
    return;
  }

  // --- HOLAT 3: Holat o'zgarmadi (hali ham ofisda yoki hali ham tashqarida) ---
  await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      isLiveActive: true,
      lastLocationAt: now,
    },
  });
}

/** Xodimning bugungi jonli lokatsiya holatini olish */
export async function getEmployeeLiveStatus(userId: bigint) {
  const today = getTodayDateUz();
  const attendance = await prisma.attendance.findUnique({
    where: { uq_user_attendance_date: { userId, attendanceDate: today } },
    include: {
      movements: {
        orderBy: { recordedAt: "desc" },
        take: 10,
      },
    },
  });

  if (!attendance) return null;

  return {
    isLiveActive: attendance.isLiveActive,
    currentLocationStatus: attendance.currentLocationStatus,
    awayMinutes: attendance.awayMinutes,
    inOfficeMinutes: attendance.inOfficeMinutes,
    lastLocationAt: attendance.lastLocationAt,
    movements: attendance.movements.map((m) => ({
      id: m.id.toString(),
      eventType: m.eventType,
      recordedAt: m.recordedAt,
      distanceMeters: m.distanceMeters,
      durationMinutes: m.durationMinutes,
    })),
  };
}

/** Muayyan davomat yozuvining barcha harakatlari (Timeline) */
export async function getAttendanceMovements(attendanceId: bigint) {
  const movements = await prisma.attendanceMovement.findMany({
    where: { attendanceId },
    orderBy: { recordedAt: "asc" },
  });

  return movements.map((m) => ({
    id: m.id.toString(),
    eventType: m.eventType,
    recordedAt: m.recordedAt,
    distanceMeters: m.distanceMeters,
    durationMinutes: m.durationMinutes,
  }));
}
