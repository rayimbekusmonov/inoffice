import { Router } from "express";
import { handleTelegramWebhook } from "../controllers/telegramWebhook.controller";

const router = Router();

// POST /api/v1/telegram/webhook
router.post("/webhook", handleTelegramWebhook);

export default router;
