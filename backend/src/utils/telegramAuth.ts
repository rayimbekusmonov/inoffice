import crypto from "crypto";
import { env } from "../config/env";

export interface TelegramUserPayload {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

export interface ValidatedInitData {
  user: TelegramUserPayload;
  authDate: number;
  startParam?: string | null;
}

/**
 * TTning 4.1-bo'limiga muvofiq:
 * - window.Telegram.WebApp.initData qatorini oladi
 * - undagi hash qiymatini Bot Token orqali HMAC-SHA256 bilan tekshiradi
 * - agar to'g'ri bo'lsa, ichidagi user ma'lumotini qaytaradi
 *
 * Telegram rasmiy algoritmi:
 * secret_key = HMAC_SHA256("WebAppData", BOT_TOKEN)
 * data_check_string = barcha "key=value" juftliklari (hash dan tashqari),
 *                      kalit bo'yicha alifbo tartibida, "\n" bilan qo'shilgan
 * hisoblangan_hash = HMAC_SHA256(secret_key, data_check_string) (hex)
 * agar hisoblangan_hash === hash bo'lsa -> valid
 */
export function validateTelegramInitData(
  initData: string
): ValidatedInitData | null {
  if (!initData || typeof initData !== "string") {
    return null;
  }

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) {
    console.warn("[TG AUTH] hash topilmadi. Kelgan initData:", initData.slice(0, 100));
    return null;
  }
  params.delete("hash");

  const dataCheckArr: string[] = [];
  params.forEach((value, key) => {
    dataCheckArr.push(`${key}=${value}`);
  });
  dataCheckArr.sort();
  const dataCheckString = dataCheckArr.join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(env.telegramBotToken)
    .digest();

  const computedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  // Placeholder token bilan ishlashda (dev muhitida) hash mos kelmasligi tabiiy,
  // shuning uchun dev rejimda va token PLACEHOLDER bo'lsa, tekshiruvni yumshoq
  // qilib, faqat user maydonini o'qib qaytaramiz. Bu ish PROD da o'chiriladi.
  const isPlaceholderDev =
    env.nodeEnv !== "production" && env.telegramBotToken.includes("PLACEHOLDER");

  if (!isPlaceholderDev && computedHash !== hash) {
    console.warn(
      "[TG AUTH] hash mos kelmadi.",
      "kutilgan:", hash,
      "hisoblangan:", computedHash,
      "botTokenUzunligi:", env.telegramBotToken.length,
      "nodeEnv:", env.nodeEnv
    );
    return null;
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? parseInt(authDateRaw, 10) : 0;

  if (!isPlaceholderDev) {
    const now = Math.floor(Date.now() / 1000);
    if (authDate && now - authDate > env.telegramInitDataMaxAgeSeconds) {
      console.warn("[TG AUTH] initData eskirgan. authDate:", authDate, "hozir:", now);
      return null;
    }
  }

  const userRaw = params.get("user");
  if (!userRaw) {
    return null;
  }

  let user: TelegramUserPayload;
  try {
    user = JSON.parse(userRaw);
  } catch {
    return null;
  }

  if (!user || typeof user.id !== "number") {
    return null;
  }

  const startParam = params.get("start_param") || null;

  return { user, authDate, startParam };
}
