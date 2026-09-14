import { Router } from "express";
import { authGuard } from "../middleware/auth.middleware";
import { uploadSelfie, uploadLeaveDocument } from "../middleware/upload.middleware";
import {
  checkIn,
  checkOut,
  mySummary,
  createLeaveRequest,
  myLeaveRequests,
} from "../controllers/attendance.controller";

const router = Router();

router.use(authGuard);

// POST /api/v1/attendance/check-in  (multipart: latitude, longitude, selfie)
router.post("/check-in", uploadSelfie.single("selfie"), checkIn);

// POST /api/v1/attendance/check-out
router.post("/check-out", checkOut);

// GET /api/v1/attendance/my-summary?month=&year=
router.get("/my-summary", mySummary);

// Ruxsat so'rovlari (xodim tomonidan)
router.post("/leave-requests", uploadLeaveDocument.single("document"), createLeaveRequest);
router.get("/leave-requests", myLeaveRequests);

export default router;
