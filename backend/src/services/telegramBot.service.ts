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

export async function sendTelegramDocument(
  telegramId: string,
  buffer: Buffer,
  filename: string,
  caption?: string
): Promise<boolean> {
  const token = env.telegramBotToken;
  if (!token || token.includes("PLACEHOLDER") || token.includes("SHU_YERGA")) {
    return false;
  }
  try {
    const formData = new FormData();
    formData.append("chat_id", telegramId);
    if (caption) {
      formData.append("caption", caption);
      formData.append("parse_mode", "HTML");
    }
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    formData.append("document", blob, filename);

    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: "POST",
      body: formData,
    });
    return res.ok;
  } catch (err) {
    console.error("Telegram hujjat yuborishda xatolik:", err);
    return false;
  }
}
