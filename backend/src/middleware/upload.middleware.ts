import multer from "multer";

// Selfini xotirada (memory) ushlab turamiz, keyin storage.service orqali
// lokal diskka yoki S3/MinIO ga yozamiz.
const storage = multer.memoryStorage();

export const uploadSelfie = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Faqat rasm fayllariga ruxsat berilgan (selfie)"));
    }
    cb(null, true);
  },
});

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Faqat rasm fayllariga ruxsat berilgan (avatar)"));
    }
    cb(null, true);
  },
});

export const uploadLeaveDocument = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const isImage = file.mimetype.startsWith("image/");
    const isPdf = file.mimetype === "application/pdf";
    if (!isImage && !isPdf) {
      return cb(new Error("Faqat rasm (JPG, PNG) yoki PDF fayllariga ruxsat berilgan"));
    }
    cb(null, true);
  },
});
