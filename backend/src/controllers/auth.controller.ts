import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { validateTelegramInitData } from "../utils/telegramAuth";
import { signJwt } from "../utils/jwt";

/**
 * POST /api/v1/auth/telegram-login
 * Body: { initData: string }
 * TT 4.1-bo'limiga to'liq mos:
 * - login/parol yo'q
 * - initData Bot Token orqali tekshiriladi
 * - telegram_id bazada bo'lsa JWT beriladi, bo'lmasa 403
 */
export async function telegramLogin(req: Request, res: Response) {
  const { initData } = req.body ?? {};

  const validated = validateTelegramInitData(initData);
  if (!validated) {
    return res
      .status(403)
      .json({ message: "Ruxsat berilmagan: initData tekshiruvidan o'tmadi" });
  }

  const telegramId = BigInt(validated.user.id);
  const tgUsername = validated.user.username || null;
  const tgPhoto = validated.user.photo_url || null;
  const startParam = validated.startParam || null;

  let user = await prisma.user.findUnique({
    where: { telegramId },
    include: { branch: true },
  });

  // 1. Agar telegramId bo'yicha topilmasa va startParam (inviteToken) bilan kirgan bo'lsa
  if (!user && startParam) {
    const cleanToken = startParam.trim();
    const matchedByToken = await prisma.user.findFirst({
      where: { inviteToken: cleanToken },
      include: { branch: true },
    });

    if (matchedByToken) {
      user = await prisma.user.update({
        where: { id: matchedByToken.id },
        data: {
          telegramId,
          telegramUsername: tgUsername || matchedByToken.telegramUsername,
          avatarUrl: matchedByToken.avatarUrl || tgPhoto,
          inviteToken: null,
        },
        include: { branch: true },
      });
    }
  }

  // 2. Agar hali ham topilmasa va @username mavjud bo'lsa
  if (!user && tgUsername) {
    const matchedByUsername = await prisma.user.findFirst({
      where: {
        telegramUsername: { equals: tgUsername, mode: "insensitive" },
        telegramId: null,
      },
      include: { branch: true },
    });

    if (matchedByUsername) {
      user = await prisma.user.update({
        where: { id: matchedByUsername.id },
        data: {
          telegramId,
          telegramUsername: tgUsername,
          avatarUrl: matchedByUsername.avatarUrl || tgPhoto,
          inviteToken: null,
        },
        include: { branch: true },
      });
    }
  }

  if (!user) {
    return res.status(403).json({
      message:
        "Ruxsat berilmagan: bu Telegram foydalanuvchisi tizimda ro'yxatdan o'tmagan. Administratorga murojaat qiling.",
    });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "Sizning hisobingiz faol emas" });
  }

  // Telegram username va avatarUrl ni avtomatik sinxronizatsiya qilamiz
  const updateData: { telegramUsername?: string; avatarUrl?: string } = {};

  if (tgUsername && user.telegramUsername !== tgUsername) {
    updateData.telegramUsername = tgUsername;
    user.telegramUsername = tgUsername;
  }
  if (!user.avatarUrl && tgPhoto) {
    updateData.avatarUrl = tgPhoto;
    user.avatarUrl = tgPhoto;
  }

  if (Object.keys(updateData).length > 0) {
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });
    } catch (e) {
      console.error("Telegram ma'lumotlarini sinxronlashtirishda xatolik:", e);
    }
  }

  const token = signJwt({
    userId: user.id.toString(),
    telegramId: (user.telegramId ?? telegramId).toString(),
    role: user.role,
    branchId: user.branchId ? user.branchId.toString() : null,
  });

  return res.status(200).json({
    token,
    user: {
      id: user.id.toString(),
      fullName: user.fullName,
      nickname: user.nickname,
      telegramUsername: user.telegramUsername,
      avatarUrl: user.avatarUrl,
      role: user.role,
      branch: user.branch
        ? { id: user.branch.id.toString(), name: user.branch.name }
        : null,
    },
  });
}
