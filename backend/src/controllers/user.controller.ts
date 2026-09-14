import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { saveAvatar } from "../services/storage.service";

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
    telegramId: user.telegramId.toString(),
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
 * Shaxsiy profil ma'lumotlarini (ism, taxallus, telefon) tahrirlash
 */
export async function updateProfile(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);
  const { fullName, nickname, phoneNumber } = req.body;

  if (fullName !== undefined && (!fullName || !fullName.trim())) {
    return res.status(400).json({ message: "To'liq ism bo'sh bo'lishi mumkin emas" });
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(fullName !== undefined && { fullName: fullName.trim() }),
      ...(nickname !== undefined && {
        nickname: nickname ? nickname.trim().slice(0, 50) : null,
      }),
      ...(phoneNumber !== undefined && {
        phoneNumber: phoneNumber ? phoneNumber.trim().slice(0, 30) : null,
      }),
    },
    include: { branch: true },
  });

  return res.status(200).json({
    id: updated.id.toString(),
    telegramId: updated.telegramId.toString(),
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
