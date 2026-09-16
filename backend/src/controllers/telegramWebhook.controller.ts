import { Request, Response } from "express";
import { handleLiveLocationUpdate } from "../services/liveLocation.service";
import { sendTelegramMessage } from "../services/telegramBot.service";

export async function handleTelegramWebhook(req: Request, res: Response) {
  // Telegram har doim tezkor 200 OK kutadi
  res.status(200).send("OK");

  const update = req.body;
  if (!update) return;

  try {
    // 1. edited_message (Jonli lokatsiyaning harakatlanishdagi yangilanishlari)
    if (update.edited_message) {
      const msg = update.edited_message;
      const from = msg.from;
      if (from && msg.location) {
        await handleLiveLocationUpdate({
          telegramId: BigInt(from.id),
          latitude: msg.location.latitude,
          longitude: msg.location.longitude,
          livePeriod: msg.location.live_period,
        });
      }
      return;
    }

    // 2. message (Birinchi marta lokatsiya yuborilganda yoki xabarlarda)
    if (update.message) {
      const msg = update.message;
      const from = msg.from;
      if (!from) return;

      const tgIdStr = from.id.toString();

      // Agar lokatsiya yuborilgan bo'lsa
      if (msg.location) {
        // Jonli lokatsiya ekanligini tekshirish (live_period mavjudligi)
        if (!msg.location.live_period || msg.location.live_period <= 0) {
          await sendTelegramMessage(
            tgIdStr,
            "❌ <b>Bu statik (bir martalik) lokatsiya!</b>\n\nIltimos, mobil telefoningizdagi Telegram orqali <b>8 soatlik JONLI lokatsiyani</b> (Share My Live Location for 8 hours) ulashing."
          );
          return;
        }

        // Jonli lokatsiya boshlanishi
        await handleLiveLocationUpdate({
          telegramId: BigInt(from.id),
          latitude: msg.location.latitude,
          longitude: msg.location.longitude,
          livePeriod: msg.location.live_period,
        });
        return;
      }

      // Matnli buyruqlar
      if (msg.text) {
        const text = msg.text.trim();

        if (text.startsWith("/start")) {
          await sendTelegramMessage(
            tgIdStr,
            "Assalomu alaykum! <b>InOffice</b> davomat tizimi botiga xush kelibsiz. 👋\n\n" +
            "📍 Ishga kelganda avval <b>InOffice Mini App</b> orqali yuzingizni selfie qilib Check-in qiling.\n" +
            "So'ngra ushbu chatga <b>8 soatlik Jonli Lokatsiyangizni</b> yuboring. Bu ish vaqti davomida ofisda ekanligingizni fonda qayd etib boradi."
          );
          return;
        }

        if (text === "/status") {
          await sendTelegramMessage(
            tgIdStr,
            "ℹ️ Jonli lokatsiya holatini bilish uchun InOffice Mini App'iga kiring yoki yangi 8 soatlik Jonli Lokatsiya ulashing."
          );
          return;
        }
      }
    }
  } catch (err) {
    console.error("Telegram webhookni qayta ishlashda xatolik:", err);
  }
}
