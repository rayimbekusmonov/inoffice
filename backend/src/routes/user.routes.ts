import { Router } from "express";
import { authGuard } from "../middleware/auth.middleware";
import { uploadAvatar } from "../middleware/upload.middleware";
import {
  getProfile,
  updateProfile,
  uploadAvatarHandler,
} from "../controllers/user.controller";

const router = Router();

router.use(authGuard);

// GET /api/v1/user/profile
router.get("/profile", getProfile);

// PATCH /api/v1/user/profile
router.patch("/profile", updateProfile);

// POST /api/v1/user/profile/avatar
router.post("/profile/avatar", uploadAvatar.single("avatar"), uploadAvatarHandler);

export default router;
