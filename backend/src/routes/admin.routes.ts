import { Router } from "express";
import { authGuard, adminGuard } from "../middleware/auth.middleware";
import {
  dashboardToday,
  createBranch,
  listBranches,
  createUser,
  listUsers,
  updateUser,
  deactivateUser,
  exportExcel,
  listLeaveRequests,
  reviewLeaveRequest,
} from "../controllers/admin.controller";

const router = Router();

router.use(authGuard, adminGuard);

router.get("/dashboard/today", dashboardToday);

router.post("/branches", createBranch);
router.get("/branches", listBranches);

router.post("/users", createUser);
router.get("/users", listUsers);
router.patch("/users/:id", updateUser);
router.delete("/users/:id", deactivateUser);

router.get("/reports/export-excel", exportExcel);

router.get("/leave-requests", listLeaveRequests);
router.patch("/leave-requests/:id", reviewLeaveRequest);

export default router;
