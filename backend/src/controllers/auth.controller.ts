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

  const user = await prisma.user.findUnique({
    where: { telegramId },
    include: { branch: true },
  });

  if (!user) {
    return res.status(403).json({
      message:
        "Ruxsat berilmagan: bu Telegram foydalanuvchisi tizimda ro'yxatdan o'tmagan. Administratorga murojaat qiling.",
    });
  }

  if (!user.isActive) {
    return res.status(403).json({ message: "Sizning hisobingiz faol emas" });
  }

  // Agar foydalanuvchida hali avatar bo'lmasa va Telegram'dan photo_url kelgan bo'lsa, saqlaymiz
  if (!user.avatarUrl && validated.user.photo_url) {
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: validated.user.photo_url },
      });
      user.avatarUrl = validated.user.photo_url;
    } catch (e) {
      console.error("Telegram avatarUrl saqlashda xatolik:", e);
    }
  }

  const token = signJwt({
    userId: user.id.toString(),
    telegramId: user.telegramId.toString(),
    role: user.role,
    branchId: user.branchId ? user.branchId.toString() : null,
  });

  return res.status(200).json({
    token,
    user: {
      id: user.id.toString(),
      fullName: user.fullName,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      role: user.role,
      branch: user.branch
        ? { id: user.branch.id.toString(), name: user.branch.name }
        : null,
    },
  });
}
