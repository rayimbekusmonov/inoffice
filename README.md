# Telegram Mini App — Attendance & Time Tracking Platform

Bu qo'llanma sizga tizimni **haqiqiy production**ga chiqarishni, boshidan
oxirigacha, hech narsani bilmasangiz ham bajarsa bo'ladigan darajada
tushuntiradi. 5 ta bepul/arzon xizmatdan foydalanamiz:

| # | Nima uchun | Xizmat | Narxi |
|---|---|---|---|
| 1 | Kod saqlash | GitHub | Bepul |
| 2 | Ma'lumotlar bazasi (PostgreSQL) | Neon | Bepul |
| 3 | Selfie rasmlarni saqlash | Cloudflare R2 | Bepul (10GB gacha) |
| 4 | Backend server | Railway | Bepul (kichik loyihalar uchun) |
| 5 | Frontend (ilova) | Vercel | Bepul |

Bularning barchasi email bilan ro'yxatdan o'tish orqali ochiladi, karta talab
qilmaydi (Railway ba'zan tasdiqlash uchun karta so'rashi mumkin, lekin
bepul limitdan foydalansangiz pul yechilmaydi).

---

## 0-QADAM: Telegram bot va o'z ID'ingiz

1. Botingiz allaqachon BotFather orqali yaratilgan va tokeningiz bor.
   **Ishonch hosil qiling**: shu tokenni birov ko'rmagan bo'lsin. Xavfsizlik
   uchun tavsiya: BotFather'da `/mybots` → botingiz → `API Token` →
   `Revoke current token` bosib, **yangi token** oling.
2. Telegramda [@userinfobot](https://t.me/userinfobot) ga yozing — u sizga
   o'zingizning Telegram ID raqamingizni beradi (masalan `123456789`). Buni
   keyinroq o'zingizni Administrator qilib qo'shishda ishlatamiz — yozib qo'ying.

---

## 1-QADAM: Kodni GitHub'ga yuklash

1. [github.com](https://github.com) da ro'yxatdan o'ting (agar hali yo'q bo'lsa).
2. Yangi **repository** yarating (nomi: `attendance-platform`, **Private** qilib qo'ying).
3. Kompyuteringizda, loyiha papkasida:
   ```bash
   cd attendance-platform
   git init
   git add .
   git commit -m "Boshlang'ich versiya"
   git branch -M main
   git remote add origin https://github.com/SIZNING_USERNAME/attendance-platform.git
   git push -u origin main
   ```
   (`.env` fayllari `.gitignore` orqali avtomatik chiqarib tashlanadi — tokenlaringiz GitHub'ga tushmaydi, xavotir olmang.)

---

## 2-QADAM: Ma'lumotlar bazasi (Neon)

1. [neon.tech](https://neon.tech) ga kiring, GitHub hisobingiz bilan ro'yxatdan o'ting.
2. **New Project** → nom bering (masalan `attendance-db`) → yarating.
3. Ochilgan sahifada **Connection string** ko'rinadi — shunga o'xshash:
   ```
   postgresql://user:password@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Shu qatorni nusxalab, biror joyga saqlab qo'ying (keyin kerak bo'ladi — bu sizning `DATABASE_URL`).

---

## 3-QADAM: Fayl xotirasi (Cloudflare R2) — selfie rasmlar uchun

1. [dash.cloudflare.com](https://dash.cloudflare.com) da ro'yxatdan o'ting.
2. Chap menyudan **R2 Object Storage** → **Create bucket**.
   - Nomi: `attendance-selfies`
   - Location: Automatic
3. Bucket yaratilgach, **Settings** bo'limiga kiring → **Public Access** →
   **Allow Access** yoqing. Sizga `https://pub-xxxxxxxx.r2.dev` ko'rinishidagi
   **public URL** beriladi — shuni saqlab qo'ying (`S3_PUBLIC_BASE_URL`).
4. Chap menyuda **R2** → **Manage API Tokens** → **Create API Token**:
   - Permissions: **Object Read & Write**
   - Yaratilgach sizga 3 ta narsa beriladi — barchasini saqlang:
     - `Access Key ID` → `S3_ACCESS_KEY`
     - `Secret Access Key` → `S3_SECRET_KEY`
     - `Endpoint` (masalan `https://<account_id>.r2.cloudflarestorage.com`) → `S3_ENDPOINT`

---

## 4-QADAM: Backend'ni Railway'ga deploy qilish

1. [railway.app](https://railway.app) ga GitHub hisobingiz bilan kiring.
2. **New Project** → **Deploy from GitHub repo** → `attendance-platform` repongizni tanlang.
3. Railway avtomatik loyihani skanerlaydi. Chiqqan xizmat (service) ustiga bosing →
   **Settings** bo'limida:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx prisma migrate deploy && npm start`
4. **Variables** bo'limiga o'ting va quyidagi barcha o'zgaruvchilarni qo'shing
   (`backend/.env.example` faylidagi ro'yxat asosida, o'z qiymatlaringiz bilan):

   | Nomi | Qiymati |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | 2-qadamda olingan Neon connection string |
   | `TELEGRAM_BOT_TOKEN` | Sizning real bot tokeningiz |
   | `JWT_SECRET` | Tasodifiy uzun matn (terminalda `openssl rand -hex 32` yozib chiqarib oling) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `STORAGE_MODE` | `s3` |
   | `S3_ENDPOINT` | 3-qadamdagi Endpoint |
   | `S3_BUCKET` | `attendance-selfies` |
   | `S3_ACCESS_KEY` | 3-qadamdagi Access Key ID |
   | `S3_SECRET_KEY` | 3-qadamdagi Secret Access Key |
   | `S3_REGION` | `auto` |
   | `S3_PUBLIC_BASE_URL` | 3-qadamdagi public URL |
   | `FRONTEND_ORIGIN` | Hozircha `*` yozing, 5-qadamdan keyin aniq manzilga almashtiramiz |
   | `ABSENT_CRON_EXPRESSION` | `59 23 * * *` |
   | `TELEGRAM_INIT_DATA_MAX_AGE_SECONDS` | `86400` |

5. **Deploy** tugmasini bosing (yoki avtomatik boshlanadi). Loglarda xatolik
   bo'lmasa, **Settings → Networking → Generate Domain** bosib, backend uchun
   ochiq https manzil oling — masalan:
   ```
   https://attendance-backend-production.up.railway.app
   ```
   Shuni saqlab qo'ying — bu sizning **backend URL**.
6. Tekshirish: brauzerda `https://<backend-url>/health` ni oching —
   `{"status":"ok",...}` chiqishi kerak.

---

## 5-QADAM: Frontend'ni Vercel'ga deploy qilish

1. [vercel.com](https://vercel.com) ga GitHub hisobingiz bilan kiring.
2. **Add New** → **Project** → `attendance-platform` repongizni tanlang.
3. **Root Directory** qismida `frontend` ni tanlang (muhim!).
4. **Environment Variables** bo'limiga qo'shing:
   | Nomi | Qiymati |
   |---|---|
   | `VITE_API_URL` | `https://<4-qadamdagi backend URL>/api/v1` |
5. **Deploy** bosing. Bir necha daqiqada tayyor bo'ladi va sizga manzil beradi:
   ```
   https://attendance-platform.vercel.app
   ```
   Shuni saqlab qo'ying — bu sizning **frontend URL**.

---

## 6-QADAM: Backend'ga frontend manzilini bildirish

1. Railway'ga qaytib, backend xizmatingizning **Variables** bo'limida
   `FRONTEND_ORIGIN` ni `*` dan haqiqiy manzilga o'zgartiring:
   ```
   FRONTEND_ORIGIN=https://attendance-platform.vercel.app
   ```
2. Saqlang — Railway avtomatik qayta deploy qiladi.

---

## 7-QADAM: Botni Mini App bilan ulash

1. Telegramda [@BotFather](https://t.me/BotFather) ga yozing: `/mybots`
2. Botingizni tanlang → **Bot Settings** → **Menu Button** → **Edit Menu Button URL**
3. 5-qadamdagi frontend URL'ni kiriting:
   ```
   https://attendance-platform.vercel.app
   ```
4. Nomi so'ralsa, masalan `📋 Davomat` deb yozing.

Endi botingizni ochib, pastdagi menyu tugmasini bossangiz — Mini App ochiladi!

---

## 8-QADAM: O'zingizni Administrator qilib qo'shish

Hozircha bazada birorta ham foydalanuvchi yo'q, shuning uchun kirish uchun
avval kamida bitta Admin qo'lda qo'shilishi kerak.

Eng oson yo'l — kompyuteringizda, lokal terminalda:

```bash
cd backend
cp .env.example .env
```

`.env` faylida faqat bitta qatorni to'ldiring — `DATABASE_URL` ni **Neon**dan
olingan (2-qadamdagi) qiymat bilan almashtiring (qolganini hozircha
tegmasangiz ham bo'ladi). Keyin:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
```

Endi `prisma/seed.ts` faylini oching va:
- `100000001n` ni 0-qadamda @userinfobot bergan **o'zingizning Telegram ID**ngizga almashtiring, `fullName` ni ham o'zgartiring, `role: "ADMIN"` qoldiring.
- Ikkinchi (`100000002n`) namunaviy xodimni xohlasangiz o'chirib tashlang yoki keyin admin panel orqali haqiqiy xodim qo'shing.

So'ng:
```bash
npm run seed
```

Bu bevosita **production bazangizga** yozadi (chunki `.env` da production
`DATABASE_URL` turibdi). Endi botni oching — endi Administrator sifatida
kira olasiz, u yerdan filiallar va boshqa xodimlarni qo'sha olasiz (Xodimlar
bo'limida, ularning Telegram ID'sini so'rab, kiritib qo'yasiz).

---

## Tayyor! Endi tekshirib ko'ring

- [ ] Botni Telegram'da oching, menyu tugmasini bosing
- [ ] Administrator sifatida kirib, kamida bitta Filial qo'shing (GPS koordinata bilan)
- [ ] O'sha filialga xodim(lar) qo'shing (ularning Telegram ID'si kerak)
- [ ] Xodim sifatida botni ochib, "Keldim" tugmasini bosib ko'ring (filial radiusida turib)
- [ ] Admin panelda "Excel hisobotni yuklab olish" tugmasini sinab ko'ring

## Muammo chiqsa

- **Railway loglarini tekshiring**: xizmat sahifasida **Deployments** →
  oxirgi deploy → **View Logs**. Xato matnini menga yuboring.
- **CORS xatosi** chiqsa (brauzer konsolida "blocked by CORS policy"): 6-qadamni tekshiring — `FRONTEND_ORIGIN` aniq to'g'ri yozilganiga (`https://` bilan, oxirida `/` siz) ishonch hosil qiling.
- **403 "Ruxsat berilmagan"** chiqsa: sizning Telegram ID bazada yo'q degani — 8-qadamni tekshiring.

## Loyiha tuzilishi (texnik ma'lumot uchun)

```
attendance-platform/
├── backend/    → Node.js + Express + TypeScript + Prisma + PostgreSQL (REST API)
│   ├── src/services/storage.service.ts  → S3/R2 ga selfie yuklash
│   ├── src/utils/telegramAuth.ts        → initData HMAC-SHA256 tekshiruvi
│   ├── src/utils/haversine.ts           → GPS masofa hisobi
│   ├── src/jobs/absentCron.ts           → kunlik avtomatik ABSENT belgilash
│   └── src/routes/                       → TT 6-bo'limidagi barcha endpointlar
└── frontend/   → React (Vite) + TypeScript + Tailwind + @telegram-apps/sdk-react
    ├── src/pages/EmployeeHome.tsx        → Keldim/Ketdim, kalendar
    └── src/pages/Admin*.tsx              → filiallar, xodimlar, hisobotlar
```
