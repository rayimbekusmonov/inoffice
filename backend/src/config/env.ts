import dotenv from "dotenv";
dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}

export const env = {
  port: parseInt(process.env.PORT || "4000", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  databaseUrl: required("DATABASE_URL"),

  // Taxminiy/placeholder token - real Bot Token bilan .env faylida almashtiring
  telegramBotToken: required(
    "TELEGRAM_BOT_TOKEN",
    "123456789:AA_PLACEHOLDER_BOT_TOKEN_REPLACE_ME_LATER"
  ),

  jwtSecret: required("JWT_SECRET", "dev_placeholder_secret_change_me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",

  storageMode: (process.env.STORAGE_MODE as "local" | "s3") || "local",
  localUploadDir: process.env.LOCAL_UPLOAD_DIR || "uploads/selfies",

  s3: {
    endpoint: process.env.S3_ENDPOINT || "",
    bucket: process.env.S3_BUCKET || "",
    accessKey: process.env.S3_ACCESS_KEY || "",
    secretKey: process.env.S3_SECRET_KEY || "",
    region: process.env.S3_REGION || "us-east-1",
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL || "",
  },

  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",

  absentCronExpression: process.env.ABSENT_CRON_EXPRESSION || "59 23 * * *",

  // Render kabi "sleep" qiladigan bepul hostinglarda ichki node-cron ishlamay
  // qolishi mumkin. Shu sabab tashqaridan (Render Cron Job / cron-job.org)
  // HTTP orqali chaqirsa bo'ladigan endpoint ham qo'shilgan - shu sirni talab qiladi.
  cronSecret: process.env.CRON_SECRET || "",

  telegramInitDataMaxAgeSeconds: parseInt(
    process.env.TELEGRAM_INIT_DATA_MAX_AGE_SECONDS || "86400",
    10
  ),
};

if (env.telegramBotToken.includes("PLACEHOLDER")) {
  // eslint-disable-next-line no-console
  console.warn(
    "[OGOHLANTIRISH] TELEGRAM_BOT_TOKEN hozircha PLACEHOLDER qiymatda turibdi. " +
      "Real botni ishga tushirishdan oldin .env faylida uni almashtiring."
  );
}
