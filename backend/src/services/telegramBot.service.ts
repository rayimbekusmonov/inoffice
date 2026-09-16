import { env } from "../config/env";

export async function sendTelegramMessage(
  telegramId: string,
  text: string,
  replyMarkup?: any
): Promise<void> {
  const token = env.telegramBotToken;
  if (!token || token.includes("PLACEHOLDER") || token.includes("SHU_YERGA")) {
    return;
  }
  try {
    const payload: any = {
      chat_id: telegramId,
      text,
      parse_mode: "HTML",
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error("Telegram xabar yuborishda xatolik:", err);
  }
}
