import { Router, Request, Response } from "express";
import { env } from "../config/env";
import { markAbsentEmployees } from "../jobs/absentCron";

const router = Router();

/**
 * POST /api/v1/internal/cron/mark-absent
 * Header: x-cron-secret: <CRON_SECRET>
 *
 * Render (yoki boshqa) bepul hostinglarda ilova g'ayrifaollikda "uxlab
 * qolishi" mumkin, shu sababli ichki node-cron kafolatlanmagan holatga
 * tushadi. Shu endpoint orqali tashqi bir xizmat (Render Cron Job,
 * cron-job.org va h.k.) belgilangan vaqtda so'rov yuborib, xuddi shu
 * ABSENT belgilash mantig'ini ishga tushira oladi.
 */
router.post("/cron/mark-absent", async (req: Request, res: Response) => {
  const secret = req.headers["x-cron-secret"];

  if (!env.cronSecret) {
    return res.status(500).json({
      message: "CRON_SECRET .env da sozlanmagan - bu endpoint o'chirilgan",
    });
  }

  if (secret !== env.cronSecret) {
    return res.status(403).json({ message: "Noto'g'ri cron sekret kaliti" });
  }

  try {
    await markAbsentEmployees();
    return res.status(200).json({ message: "ABSENT belgilash muvaffaqiyatli bajarildi" });
  } catch (err) {
    console.error("[CRON HTTP] xatolik:", err);
    return res.status(500).json({ message: "Ichki xatolik yuz berdi" });
  }
});

export default router;
