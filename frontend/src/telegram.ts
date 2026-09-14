// Telegram Mini App SDK bilan minimal ishlash uchun yordamchi funksiyalar.
// TT 4.1: window.Telegram.WebApp.initData orqali autentifikatsiya.

declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        initDataUnsafe: Record<string, unknown>;
        ready: () => void;
        expand: () => void;
        close: () => void;
        MainButton: {
          setText: (text: string) => void;
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
        };
        BackButton: {
          show: () => void;
          hide: () => void;
          onClick: (cb: () => void) => void;
          offClick: (cb: () => void) => void;
          isVisible: boolean;
        };
        HapticFeedback?: {
          notificationOccurred: (type: "success" | "error" | "warning") => void;
        };
      };
    };
  }
}

export function getTelegramWebApp() {
  return typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
}

/**
 * Ishonchli initData ni qaytaradi. Agar ilova brauzerda (Telegram tashqarisida)
 * ochilgan bo'lsa, dasturchi/test rejimida bo'sh string qaytaradi -
 * backend PLACEHOLDER token bilan ishlaganda buni ham qabul qiladi (dev only).
 */
export function getInitData(): string {
  const webApp = getTelegramWebApp();
  if (webApp?.initData) {
    return webApp.initData;
  }
  // Test/dev rejimi uchun soxta initData (backendning dev-placeholder tekshiruvi bilan ishlaydi)
  return "user=%7B%22id%22%3A100000002%2C%22first_name%22%3A%22Test%22%7D&auth_date=0&hash=devplaceholder";
}

export function initTelegramApp() {
  const webApp = getTelegramWebApp();
  webApp?.ready();
  webApp?.expand();
}

export function hapticSuccess() {
  getTelegramWebApp()?.HapticFeedback?.notificationOccurred("success");
}

export function hapticError() {
  getTelegramWebApp()?.HapticFeedback?.notificationOccurred("error");
}

/**
 * Telegram BackButton ni ko'rsatadi va callback ulanadi.
 * Sahifadan chiqilganda albatta hideBackButton() chaqirilsin.
 */
export function showBackButton(callback: () => void) {
  const backButton = getTelegramWebApp()?.BackButton;
  if (!backButton) return;
  backButton.onClick(callback);
  backButton.show();
}

/**
 * Telegram BackButton ni yashiradi va callbackni olib tashlaydi.
 */
export function hideBackButton(callback: () => void) {
  const backButton = getTelegramWebApp()?.BackButton;
  if (!backButton) return;
  backButton.offClick(callback);
  backButton.hide();
}

/**
 * Telegram ichida chat, bot yoki kanal havolasini ochish.
 * Telegram WebApp ning rasmiy openTelegramLink funksiyasidan foydalanadi (sandboxdan chiqadi).
 */
export function openTelegramLink(url: string) {
  const tg = getTelegramWebApp();
  if (tg && typeof (tg as any).openTelegramLink === "function") {
    (tg as any).openTelegramLink(url);
  } else {
    window.open(url, "_blank");
  }
}

/**
 * Tashqi havolalarni (masalan tel: yoki http) Telegram WebApp orqali xavfsiz ochish.
 */
export function openExternalLink(url: string) {
  const tg = getTelegramWebApp();
  if (tg && typeof (tg as any).openLink === "function") {
    (tg as any).openLink(url);
  } else {
    window.location.href = url;
  }
}

export {};
