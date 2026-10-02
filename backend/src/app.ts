import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { env } from "./config/env";
import authRoutes from "./routes/auth.routes";
import attendanceRoutes from "./routes/attendance.routes";
import adminRoutes from "./routes/admin.routes";
import internalRoutes from "./routes/internal.routes";
import userRoutes from "./routes/user.routes";
import telegramRoutes from "./routes/telegram.routes";

export const app = express();

// BigInt ni JSON.stringify qila olmaydi — bu global patch barcha endpointlarga ta'sir qiladi.
// Har qanday BigInt avtomatik ravishda string ga o'giriladi.
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

// Render/Railway kabi hostinglar reverse proxy orqasida ishlaydi -
// bu sozlama to'g'ri protokol/IP aniqlanishi uchun kerak.
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: false }));

// FRONTEND_ORIGIN .env da vergul bilan bir nechta manzil bo'lishi mumkin
const allowedOrigins = env.frontendOrigin
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, "");
      if (
        allowedOrigins.includes(cleanOrigin) ||
        cleanOrigin.endsWith(".vercel.app") ||
        cleanOrigin.includes("localhost")
      ) {
        return callback(null, true);
      }
      console.warn(`[CORS] Bloklandi: ${origin}. Ruxsat etilganlar:`, allowedOrigins);
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

// Lokal saqlangan selfilarni statik xizmat sifatida berish (dev uchun)
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "InOffice API", time: new Date().toISOString() });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/attendance", attendanceRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/internal", internalRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/telegram", telegramRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ message: `Yo'l topilmadi: ${req.method} ${req.originalUrl}` });
});

// Global xatoliklarni ushlash (masalan Multer xatoligi)
app.use(
  (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(err.status || 500).json({ message: err.message || "Ichki server xatoligi" });
  }
);
