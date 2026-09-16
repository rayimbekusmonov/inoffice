import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { saveAvatar } from "../services/storage.service";
import { getTodayDateUz } from "../utils/timezone";

/**
 * GET /api/v1/user/profile
 * Joriy foydalanuvchining shaxsiy profili ma'lumotlarini olish
 */
export async function getProfile(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { branch: true },
  });

  if (!user) {
    return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  }

  return res.status(200).json({
    id: user.id.toString(),
    telegramId: user.telegramId ? user.telegramId.toString() : "",
    telegramUsername: user.telegramUsername,
    fullName: user.fullName,
    nickname: user.nickname,
    avatarUrl: user.avatarUrl,
    phoneNumber: user.phoneNumber,
    role: user.role,
    workStartTime: user.workStartTime,
    workEndTime: user.workEndTime,
    gracePeriodMinutes: user.gracePeriodMinutes,
    branch: user.branch
      ? {
          id: user.branch.id.toString(),
          name: user.branch.name,
          radiusMeters: user.branch.radiusMeters,
        }
      : null,
  });
}

/**
 * PATCH /api/v1/user/profile
 * Shaxsiy profil ma'lumotlarini (taxallus, telefon) tahrirlash.
 * DIQQAT: To'liq ism (F.I.Sh) faqat Administrator tomonidan o'zgartirilishi mumkin.
 */
export async function updateProfile(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);
  const isAdmin = req.user!.role === "ADMIN" || req.user!.role === "SUPER_ADMIN";
  const { fullName, nickname, phoneNumber } = req.body;

  if (isAdmin && fullName !== undefined && (!fullName || !fullName.trim())) {
    return res.status(400).json({ message: "To'liq ism bo'sh bo'lishi mumkin emas" });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  }

  const cleanNickname = nickname !== undefined
    ? (nickname ? nickname.replace(/^@+/, "").trim().slice(0, 50) : null)
    : undefined;

  const shouldSyncUsername =
    cleanNickname &&
    cleanNickname.toLowerCase() !== "user" &&
    /^[a-zA-Z0-9_]{3,32}$/.test(cleanNickname) &&
    (!user.telegramUsername || user.telegramUsername.toLowerCase() === "user");

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(isAdmin && fullName !== undefined && { fullName: fullName.trim() }),
      ...(cleanNickname !== undefined && { nickname: cleanNickname }),
      ...(shouldSyncUsername && { telegramUsername: cleanNickname }),
      ...(phoneNumber !== undefined && {
        phoneNumber: phoneNumber ? phoneNumber.trim().slice(0, 30) : null,
      }),
    },
    include: { branch: true },
  });

  return res.status(200).json({
    id: updated.id.toString(),
    telegramId: updated.telegramId ? updated.telegramId.toString() : "",
    fullName: updated.fullName,
    nickname: updated.nickname,
    avatarUrl: updated.avatarUrl,
    phoneNumber: updated.phoneNumber,
    role: updated.role,
    branch: updated.branch
      ? {
          id: updated.branch.id.toString(),
          name: updated.branch.name,
          radiusMeters: updated.branch.radiusMeters,
        }
      : null,
  });
}

/**
 * GET /api/v1/user/colleagues
 * Hamkasblar ro'yxati (oddiy xodimlar uchun, maxfiy ma'lumotlarsiz)
 */
export async function getColleagues(req: Request, res: Response) {
  const today = getTodayDateUz();

  // Barcha faol va taklifni qabul qilgan xodimlar (hali ulanmagan takliflar faqat adminga ko'rinadi)
  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      telegramId: { not: null },
      inviteToken: null,
    },
    include: { branch: true },
    orderBy: { fullName: "asc" },
  });

  // Bugungi davomat (kim kelgan)
  const attendances = await prisma.attendance.findMany({
    where: {
      attendanceDate: today,
      checkInTime: { not: null },
    },
    select: { userId: true },
  });
  const presentUserIds = new Set(attendances.map((a) => a.userId.toString()));

  // Bugungi rasmiy tasdiqlangan ta'tillar
  const leaves = await prisma.leaveRequest.findMany({
    where: {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today },
    },
    select: { userId: true },
  });
  const onLeaveUserIds = new Set(leaves.map((l) => l.userId.toString()));

  const currentUserId = req.user!.userId;

  const colleagues = users.map((u) => {
    const uid = u.id.toString();
    let status: "IN_OFFICE" | "OUT_OF_OFFICE" | "ON_LEAVE" = "OUT_OF_OFFICE";

    if (onLeaveUserIds.has(uid)) {
      status = "ON_LEAVE";
    } else if (presentUserIds.has(uid)) {
      status = "IN_OFFICE";
    }

    // Yaroqli username aniqlash (hech qachon generic 'user' bo'lmasligi kerak)
    let validUsername: string | null = null;
    if (u.telegramUsername) {
      const tgU = u.telegramUsername.replace(/^@+/, "").trim();
      if (tgU && tgU.toLowerCase() !== "user" && /^[a-zA-Z0-9_]{3,32}$/.test(tgU)) {
        validUsername = tgU;
      }
    }
    if (!validUsername && u.nickname) {
      const nick = u.nickname.replace(/^@+/, "").trim();
      if (nick && nick.toLowerCase() !== "user" && /^[a-zA-Z0-9_]{3,32}$/.test(nick)) {
        validUsername = nick;
      }
    }

    return {
      id: uid,
      isSelf: uid === currentUserId,
      fullName: u.fullName,
      nickname: u.nickname && u.nickname.toLowerCase() !== "user" ? u.nickname.replace(/^@+/, "") : null,
      avatarUrl: u.avatarUrl,
      phoneNumber: u.phoneNumber,
      telegramId: u.telegramId ? u.telegramId.toString() : "",
      telegramUsername: validUsername,
      branchName: u.branch?.name ?? "Filialsiz",
      role: u.role,
      status,
    };
  });

  return res.status(200).json(colleagues);
}

/**
 * POST /api/v1/user/profile/avatar
 * Yangi profil rasmi yuklash
 */
export async function uploadAvatarHandler(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);

  if (!req.file) {
    return res.status(400).json({ message: "Rasm fayli yuklanmadi (avatar maydoni talab qilinadi)" });
  }

  try {
    const avatarUrl = await saveAvatar(
      req.file.buffer,
      req.file.originalname,
      userId.toString()
    );

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });

    return res.status(200).json({
      message: "Profil rasmi muvaffaqiyatli yangilandi",
      avatarUrl: updated.avatarUrl,
    });
  } catch (error: any) {
    console.error("Avatar yuklashda xatolik:", error);
    return res.status(500).json({ message: error.message || "Rasm yuklashda xatolik yuz berdi" });
  }
}
