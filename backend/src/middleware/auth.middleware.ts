import { Request, Response, NextFunction } from "express";
import { verifyJwt } from "../utils/jwt";

/**
 * TTning 4.1-bo'limi: "Tekshiruvdan o'tgan telegram_id bazada mavjud bo'lsa,
 * unga ichki JWT sessiya beriladi; mavjud bo'lmasa, 403 qaytariladi."
 * Bu middleware har bir himoyalangan endpoint uchun JWT ni tekshiradi.
 */
export function authGuard(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Avtorizatsiya talab qilinadi" });
  }

  const token = header.substring("Bearer ".length);
  try {
    const payload = verifyJwt(token);
    req.user = payload;
    next();
  } catch {
    return res.status(403).json({ message: "Ruxsat berilmagan (token noto'g'ri yoki eskirgan)" });
  }
}

export function adminGuard(req: Request, res: Response, next: NextFunction) {
  if (!req.user || (req.user.role !== "ADMIN" && req.user.role !== "SUPER_ADMIN")) {
    return res
      .status(403)
      .json({ message: "Bu amal faqat Administrator uchun ruxsat etilgan" });
  }
  next();
}

export function superAdminGuard(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "SUPER_ADMIN") {
    return res
      .status(403)
      .json({ message: "Bu amal faqat Bosh Administrator uchun ruxsat etilgan" });
  }
  next();
}
