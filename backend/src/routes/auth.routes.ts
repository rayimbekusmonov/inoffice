import { Router } from "express";
import { telegramLogin } from "../controllers/auth.controller";

const router = Router();

// POST /api/v1/auth/telegram-login
router.post("/telegram-login", telegramLogin);

export default router;
