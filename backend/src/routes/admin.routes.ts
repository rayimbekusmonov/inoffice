import { Router } from "express";
import { authGuard, adminGuard, superAdminGuard } from "../middleware/auth.middleware";
import {
  dashboardToday,
  createBranch,
  listBranches,
  updateBranch,
  deleteBranch,
  createUser,
  listUsers,
  updateUser,
  deactivateUser,
  deleteUserPermanently,
  exportExcel,
  sendExcelToTelegram,
  getMonthlyStats,
  listLeaveRequests,
  reviewLeaveRequest,
  getAttendanceMovementsHandler,
} from "../controllers/admin.controller";

const router = Router();

router.use(authGuard, adminGuard);

router.get("/dashboard/today", dashboardToday);

router.post("/branches", createBranch);
router.get("/branches", listBranches);
router.patch("/branches/:id", updateBranch);
router.delete("/branches/:id", superAdminGuard, deleteBranch);

router.post("/users", createUser);
router.get("/users", listUsers);
router.patch("/users/:id", updateUser);
router.delete("/users/:id/permanent", deleteUserPermanently);
router.delete("/users/:id", deactivateUser);

router.get("/reports/export-excel", exportExcel);
router.post("/reports/send-telegram", sendExcelToTelegram);
router.get("/reports/monthly-stats", getMonthlyStats);

router.get("/leave-requests", listLeaveRequests);
router.patch("/leave-requests/:id", reviewLeaveRequest);

router.get("/attendances/:attendanceId/movements", getAttendanceMovementsHandler);

export default router;
