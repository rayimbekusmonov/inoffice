import fs from "fs";
import path from "path";
import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env";

/**
 * TTdagi "Fayl xotirasi: MinIO / AWS S3 mos saqlagich" talabiga to'liq mos.
 *
 * STORAGE_MODE=local -> diskka yozadi (faqat lokal dev uchun, production'da
 *   ko'pchilik hosting'lar diskni har deploy'da tozalab yuboradi - ISHLATMANG!)
 * STORAGE_MODE=s3    -> S3, Cloudflare R2, MinIO yoki boshqa S3-mos xizmatga
 *   yuklaydi. Bittasi ulansa kifoya, kod hech qanday o'zgarishsiz ishlaydi.
 */

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (s3Client) return s3Client;

  // Cloudflare R2 uchun region "auto" bo'lishi kerak, lekin
  // @aws-sdk/client-s3 ba'zi versiyalarda noodatiy region nomlarini rad etadi.
  // Endpoint berilganda (R2/MinIO) region ni doim "auto" ga qaytaramiz.
  const region = env.s3.endpoint ? "auto" : (env.s3.region || "us-east-1");

  s3Client = new S3Client({
    region,
    endpoint: env.s3.endpoint || undefined,
    forcePathStyle: !!env.s3.endpoint,
    credentials: {
      accessKeyId: env.s3.accessKey,
      secretAccessKey: env.s3.secretKey,
    },
  });
  return s3Client;
}


export async function saveSelfie(
  buffer: Buffer,
  originalName: string,
  userId: string
): Promise<string> {
  const ext = path.extname(originalName || "") || ".jpg";
  const fileName = `selfies/${userId}_${Date.now()}_${crypto
    .randomBytes(4)
    .toString("hex")}${ext}`;

  if (env.storageMode === "s3") {
    if (!env.s3.bucket || !env.s3.accessKey || !env.s3.secretKey) {
      throw new Error(
        "STORAGE_MODE=s3 tanlangan, lekin S3_BUCKET / S3_ACCESS_KEY / S3_SECRET_KEY to'ldirilmagan (.env fayliga qarang)"
      );
    }

    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: fileName,
        Body: buffer,
        ContentType: guessContentType(ext),
      })
    );

    // Public URL: agar S3_PUBLIC_BASE_URL berilgan bo'lsa o'shani ishlatamiz
    // (masalan Cloudflare R2 public bucket manzili yoki CDN manzili).
    if (env.s3.publicBaseUrl) {
      return `${env.s3.publicBaseUrl.replace(/\/$/, "")}/${fileName}`;
    }
    // Aks holda standart AWS S3 ko'rinishidagi manzil quriladi.
    return `https://${env.s3.bucket}.s3.${env.s3.region}.amazonaws.com/${fileName}`;
  }

  // ---- LOCAL rejim: faqat dev/test uchun ----
  const dir = path.resolve(process.cwd(), env.localUploadDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const localFileName = path.basename(fileName);
  const fullPath = path.join(dir, localFileName);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/selfies/${localFileName}`;
}

export async function saveAvatar(
  buffer: Buffer,
  originalName: string,
  userId: string
): Promise<string> {
  const ext = path.extname(originalName || "") || ".jpg";
  const fileName = `avatars/${userId}_${Date.now()}_${crypto
    .randomBytes(4)
    .toString("hex")}${ext}`;

  if (env.storageMode === "s3") {
    if (!env.s3.bucket || !env.s3.accessKey || !env.s3.secretKey) {
      throw new Error(
        "STORAGE_MODE=s3 tanlangan, lekin S3_BUCKET / S3_ACCESS_KEY / S3_SECRET_KEY to'ldirilmagan (.env fayliga qarang)"
      );
    }

    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: fileName,
        Body: buffer,
        ContentType: guessContentType(ext),
      })
    );

    if (env.s3.publicBaseUrl) {
      return `${env.s3.publicBaseUrl.replace(/\/$/, "")}/${fileName}`;
    }
    return `https://${env.s3.bucket}.s3.${env.s3.region}.amazonaws.com/${fileName}`;
  }

  // ---- LOCAL rejim ----
  const dir = path.resolve(process.cwd(), "uploads/avatars");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const localFileName = path.basename(fileName);
  const fullPath = path.join(dir, localFileName);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/avatars/${localFileName}`;
}

export async function saveDocument(
  buffer: Buffer,
  originalName: string,
  userId: string
): Promise<string> {
  const ext = path.extname(originalName || "") || ".jpg";
  const fileName = `documents/${userId}_${Date.now()}_${crypto
    .randomBytes(4)
    .toString("hex")}${ext}`;

  if (env.storageMode === "s3") {
    if (!env.s3.bucket || !env.s3.accessKey || !env.s3.secretKey) {
      throw new Error(
        "STORAGE_MODE=s3 tanlangan, lekin S3_BUCKET / S3_ACCESS_KEY / S3_SECRET_KEY to'ldirilmagan (.env fayliga qarang)"
      );
    }

    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: fileName,
        Body: buffer,
        ContentType: guessContentType(ext),
      })
    );

    if (env.s3.publicBaseUrl) {
      return `${env.s3.publicBaseUrl.replace(/\/$/, "")}/${fileName}`;
    }
    return `https://${env.s3.bucket}.s3.${env.s3.region}.amazonaws.com/${fileName}`;
  }

  // ---- LOCAL rejim ----
  const dir = path.resolve(process.cwd(), "uploads/documents");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const localFileName = path.basename(fileName);
  const fullPath = path.join(dir, localFileName);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/documents/${localFileName}`;
}

function guessContentType(ext: string): string {
  const map: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
  };
  return map[ext.toLowerCase()] || "application/octet-stream";
}
