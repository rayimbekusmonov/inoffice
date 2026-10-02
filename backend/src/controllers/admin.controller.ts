import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { generateMonthlyExcelReport } from "../services/excel.service";
import { getTodayDateUz } from "../utils/timezone";
import { getAttendanceMovements } from "../services/liveLocation.service";
import { sendTelegramDocument } from "../services/telegramBot.service";

/** Telegram Bot orqali xodimga DM yuborish */
async function sendTelegramMessage(telegramId: string, text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: telegramId, text, parse_mode: "HTML" }),
    });
  } catch (err) {
    console.error("Telegram xabar yuborishda xatolik:", err);
  }
}

/** GET /api/v1/admin/dashboard/today */
export async function dashboardToday(req: Request, res: Response) {
  const today = getTodayDateUz();

  // Faol xodimlar ro'yxati
  const employees = await prisma.user.findMany({
    where: { isActive: true, role: "EMPLOYEE" },
    include: { branch: true },
    orderBy: { fullName: "asc" },
  });

  const total = employees.length;

  // Bugungi davomat yozuvlari
  const attendancesToday = await prisma.attendance.findMany({
    where: { attendanceDate: today },
  });
  const attendanceMap = new Map(attendancesToday.map((a) => [a.userId.toString(), a]));

  // Bugungi tasdiqlangan ta'tillar
  const approvedLeavesToday = await prisma.leaveRequest.findMany({
    where: {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today },
    },
  });
  const onLeaveUserIds = new Set(approvedLeavesToday.map((l) => l.userId.toString()));

  // Kutilayotgan ta'til arizalari soni
  const pendingLeavesCount = await prisma.leaveRequest.count({
    where: { status: "PENDING" },
  });

  let present = 0;
  let late = 0;
  let absent = 0;
  let onLeave = 0;

  const records = employees.map((emp) => {
    const uid = emp.id.toString();
    const att = attendanceMap.get(uid);
    const isOnLeave = onLeaveUserIds.has(uid);

    let status = "PENDING_CHECKIN";
    let checkInTime: Date | null = null;
    let checkOutTime: Date | null = null;
    let lateMinutes = 0;
    let selfieUrl: string | null = null;

    if (isOnLeave) {
      status = "ON_LEAVE";
      onLeave++;
    } else if (att) {
      status = att.status;
      checkInTime = att.checkInTime;
      checkOutTime = att.checkOutTime;
      lateMinutes = att.lateMinutes;
      selfieUrl = att.selfieUrl;

      if (att.checkInTime) {
        present++;
        if (att.status === "LATE") late++;
      } else if (att.status === "ABSENT") {
        absent++;
      }
    }

    return {
      id: uid,
      fullName: emp.fullName,
      nickname: emp.nickname,
      avatarUrl: emp.avatarUrl,
      phoneNumber: emp.phoneNumber,
      branchName: emp.branch?.name ?? "Filialsiz",
      branchId: emp.branchId ? emp.branchId.toString() : null,
      status,
      checkInTime,
      checkOutTime,
      lateMinutes,
      selfieUrl,
      attendanceId: att?.id ? att.id.toString() : null,
      inOfficeMinutes: att?.inOfficeMinutes ?? 0,
      awayMinutes: att?.awayMinutes ?? 0,
      isLiveActive: att?.isLiveActive ?? false,
      currentLocationStatus: att?.currentLocationStatus ?? "UNKNOWN",
      lastLocationAt: att?.lastLocationAt ?? null,
    };
  });

  return res.status(200).json({
    total,
    present,
    late,
    absent,
    onLeave,
    pendingLeavesCount,
    records,
  });
}

/** POST /api/v1/admin/branches */
export async function createBranch(req: Request, res: Response) {
  const { name, latitude, longitude, radiusMeters, workStartTime, workEndTime, gracePeriodMinutes } = req.body;
  if (!name || latitude === undefined || longitude === undefined) {
    return res
      .status(400)
      .json({ message: "name, latitude, longitude talab qilinadi" });
  }

  const branch = await prisma.branch.create({
    data: {
      name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      radiusMeters: radiusMeters ? parseInt(radiusMeters, 10) : 50,
      workStartTime: workStartTime
        ? new Date(`1970-01-01T${workStartTime}Z`)
        : new Date("1970-01-01T09:00:00Z"),
      workEndTime: workEndTime
        ? new Date(`1970-01-01T${workEndTime}Z`)
        : new Date("1970-01-01T18:00:00Z"),
      gracePeriodMinutes: gracePeriodMinutes ? parseInt(gracePeriodMinutes, 10) : 10,
    },
  });

  return res.status(201).json({
    id: branch.id.toString(),
    name: branch.name,
    latitude: branch.latitude,
    longitude: branch.longitude,
    radiusMeters: branch.radiusMeters,
    workStartTime: branch.workStartTime,
    workEndTime: branch.workEndTime,
    gracePeriodMinutes: branch.gracePeriodMinutes,
  });
}

/** PATCH /api/v1/admin/branches/:id - filialni tahrirlash */
export async function updateBranch(req: Request, res: Response) {
  const { id } = req.params;
  const { name, latitude, longitude, radiusMeters, workStartTime, workEndTime, gracePeriodMinutes } = req.body;

  const branch = await prisma.branch.update({
    where: { id: BigInt(id) },
    data: {
      ...(name !== undefined && { name }),
      ...(latitude !== undefined && { latitude: parseFloat(latitude) }),
      ...(longitude !== undefined && { longitude: parseFloat(longitude) }),
      ...(radiusMeters !== undefined && { radiusMeters: parseInt(radiusMeters, 10) }),
      ...(workStartTime !== undefined && {
        workStartTime: new Date(`1970-01-01T${workStartTime}Z`),
      }),
      ...(workEndTime !== undefined && {
        workEndTime: new Date(`1970-01-01T${workEndTime}Z`),
      }),
      ...(gracePeriodMinutes !== undefined && {
        gracePeriodMinutes: parseInt(gracePeriodMinutes, 10),
      }),
    },
  });

  return res.status(200).json({
    id: branch.id.toString(),
    name: branch.name,
    latitude: branch.latitude,
    longitude: branch.longitude,
    radiusMeters: branch.radiusMeters,
    workStartTime: branch.workStartTime,
    workEndTime: branch.workEndTime,
    gracePeriodMinutes: branch.gracePeriodMinutes,
  });
}

/** DELETE /api/v1/admin/branches/:id - filialni o'chirish */
export async function deleteBranch(req: Request, res: Response) {
  const { id } = req.params;
  const { transferToBranchId } = req.body || {};

  const branchId = BigInt(id);

  let transferredCount = 0;
  if (transferToBranchId) {
    const targetBranchId = BigInt(transferToBranchId);
    const result = await prisma.user.updateMany({
      where: { branchId },
      data: { branchId: targetBranchId },
    });
    transferredCount = result.count;
  } else {
    await prisma.user.updateMany({
      where: { branchId },
      data: { branchId: null },
    });
  }

  await prisma.attendance.updateMany({
    where: { branchId },
    data: { branchId: null },
  });

  await prisma.branch.delete({
    where: { id: branchId },
  });

  return res.status(200).json({
    message: "Filial muvaffaqiyatli o'chirildi",
    transferredCount,
  });
}

/** GET /api/v1/admin/branches */
export async function listBranches(_req: Request, res: Response) {
  const branches = await prisma.branch.findMany({
    include: {
      _count: {
        select: { users: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.status(200).json(
    branches.map((b) => ({
      id: b.id.toString(),
      name: b.name,
      latitude: b.latitude,
      longitude: b.longitude,
      radiusMeters: b.radiusMeters,
      workStartTime: b.workStartTime,
      workEndTime: b.workEndTime,
      gracePeriodMinutes: b.gracePeriodMinutes,
      employeeCount: b._count.users,
    }))
  );
}

/** POST /api/v1/admin/users - yangi xodim profilini ochish va filialga biriktirish */
export async function createUser(req: Request, res: Response) {
  const {
    telegramId,
    telegramUsername,
    fullName,
    phoneNumber,
    role,
    branchId,
    workStartTime,
    workEndTime,
    gracePeriodMinutes,
  } = req.body;

  if (!fullName || !fullName.trim()) {
    return res.status(400).json({ message: "F.I.Sh (fullName) talab qilinadi" });
  }

  let cleanUsername = telegramUsername
    ? telegramUsername.replace(/^@+/, "").trim()
    : null;
  if (cleanUsername && cleanUsername.toLowerCase() === "user") {
    cleanUsername = null;
  }

  let parsedTelegramId: bigint | null = null;
  if (telegramId && String(telegramId).trim()) {
    try {
      parsedTelegramId = BigInt(String(telegramId).trim());
    } catch {
      return res.status(400).json({ message: "Noto'g'ri Telegram ID formati" });
    }

    const existing = await prisma.user.findUnique({
      where: { telegramId: parsedTelegramId },
    });
    if (existing) {
      return res.status(409).json({
        message: `Bu Telegram ID (${telegramId}) allaqachon tizimda ro'yxatdan o'tgan: ${existing.fullName}`,
      });
    }
  }

  // Agar Telegram ID berilmagan bo'lsa, xavfsiz inviteToken generatsiya qilamiz
  const inviteToken = !parsedTelegramId
    ? `inv_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`
    : null;

  // Agar filial ko'rsatilgan bo'lsa, filialning ish vaqti va kechikish qoidalarini olamiz
  let defaultWorkStart = new Date("1970-01-01T09:00:00Z");
  let defaultWorkEnd = new Date("1970-01-01T18:00:00Z");
  let defaultGrace = 10;

  if (branchId) {
    const branchInfo = await prisma.branch.findUnique({
      where: { id: BigInt(branchId) },
    });
    if (branchInfo) {
      defaultWorkStart = branchInfo.workStartTime;
      defaultWorkEnd = branchInfo.workEndTime;
      defaultGrace = branchInfo.gracePeriodMinutes;
    }
  }

  // SUPER_ADMIN rolini hech kim yarata olmaydi
  if (role === "SUPER_ADMIN") {
    return res.status(403).json({ message: "SUPER_ADMIN rolini yaratish mumkin emas" });
  }

  // Faqat SUPER_ADMIN ADMIN rolini bera oladi
  const callerRole = req.user?.role;
  if (role === "ADMIN" && callerRole !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Faqat Bosh Administrator yangi Admin tayinlay oladi" });
  }

  const user = await prisma.user.create({
    data: {
      telegramId: parsedTelegramId,
      telegramUsername: cleanUsername,
      inviteToken,
      fullName: fullName.trim(),
      phoneNumber: phoneNumber ?? null,
      role: role === "ADMIN" ? "ADMIN" : "EMPLOYEE",
      branchId: branchId ? BigInt(branchId) : null,
      workStartTime: workStartTime
        ? new Date(`1970-01-01T${workStartTime}Z`)
        : defaultWorkStart,
      workEndTime: workEndTime
        ? new Date(`1970-01-01T${workEndTime}Z`)
        : defaultWorkEnd,
      gracePeriodMinutes: gracePeriodMinutes ? parseInt(gracePeriodMinutes, 10) : defaultGrace,
    },
  });

  return res.status(201).json({
    id: user.id.toString(),
    telegramId: user.telegramId ? user.telegramId.toString() : null,
    telegramUsername: user.telegramUsername,
    inviteToken: user.inviteToken,
    fullName: user.fullName,
    role: user.role,
  });
}

/** GET /api/v1/admin/users?branchId= */
export async function listUsers(req: Request, res: Response) {
  const { branchId } = req.query;
  const users = await prisma.user.findMany({
    where: branchId ? { branchId: BigInt(branchId as string) } : undefined,
    include: { branch: true },
    orderBy: { fullName: "asc" },
  });

  return res.status(200).json(
    users.map((u) => ({
      id: u.id.toString(),
      telegramId: u.telegramId ? u.telegramId.toString() : null,
      telegramUsername: u.telegramUsername,
      inviteToken: u.inviteToken,
      fullName: u.fullName,
      nickname: u.nickname,
      avatarUrl: u.avatarUrl,
      role: u.role,
      isActive: u.isActive,
      phoneNumber: u.phoneNumber,
      workStartTime: u.workStartTime,
      workEndTime: u.workEndTime,
      gracePeriodMinutes: u.gracePeriodMinutes,
      branch: u.branch ? { id: u.branch.id.toString(), name: u.branch.name } : null,
    }))
  );
}

/** PATCH /api/v1/admin/users/:id - xodimni tahrirlash */
export async function updateUser(req: Request, res: Response) {
  const { id } = req.params;
  const {
    fullName,
    nickname,
    telegramUsername,
    avatarUrl,
    phoneNumber,
    role,
    branchId,
    isActive,
    workStartTime,
    workEndTime,
    gracePeriodMinutes,
  } = req.body;

  const user = await prisma.user.findUnique({ where: { id: BigInt(id) } });
  if (!user) {
    return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  }

  const callerRole = req.user?.role;
  const callerId = req.user?.userId;

  // SUPER_ADMIN ni hech kim o'zgartira olmaydi (o'zi bundan mustasno)
  if (user.role === "SUPER_ADMIN" && callerId !== id) {
    return res.status(403).json({ message: "Bosh Administratorni o'zgartira olmaysiz" });
  }

  // Faqat SUPER_ADMIN boshqa ADMIN ni o'zgartira oladi
  if (user.role === "ADMIN" && callerRole !== "SUPER_ADMIN" && callerId !== id) {
    return res.status(403).json({ message: "Faqat Bosh Administrator boshqa adminni tahrirlay oladi" });
  }

  // Hech kim yangi SUPER_ADMIN tayinlay olmaydi
  if (role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "SUPER_ADMIN rolini berish mumkin emas" });
  }

  // Faqat SUPER_ADMIN boshqa foydalanuvchining rolini o'zgartira oladi
  if (role !== undefined && role !== user.role && callerRole !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Faqat Bosh Administrator rollarni o'zgartira oladi" });
  }

  // Foydalanuvchi o'z rolini o'zi o'zgartira olmaydi
  if (callerId === id && role !== undefined && role !== user.role) {
    return res.status(400).json({ message: "O'z shaxsiy rolingizni o'zgartira olmaysiz" });
  }

  let cleanNickname = nickname !== undefined
    ? (nickname ? nickname.replace(/^@+/, "").trim().slice(0, 50) : null)
    : undefined;
  if (cleanNickname && cleanNickname.toLowerCase() === "user") {
    cleanNickname = null;
  }

  let cleanTgUsername = telegramUsername !== undefined
    ? (telegramUsername ? telegramUsername.replace(/^@+/, "").trim().slice(0, 100) : null)
    : undefined;
  if (cleanTgUsername && cleanTgUsername.toLowerCase() === "user") {
    cleanTgUsername = null;
  }

  const shouldSyncUsername =
    cleanTgUsername === undefined &&
    cleanNickname &&
    /^[a-zA-Z0-9_]{3,32}$/.test(cleanNickname) &&
    (!user.telegramUsername || user.telegramUsername.toLowerCase() === "user");

  const updated = await prisma.user.update({
    where: { id: BigInt(id) },
    data: {
      ...(fullName !== undefined && { fullName: fullName.trim() }),
      ...(cleanNickname !== undefined && { nickname: cleanNickname }),
      ...(cleanTgUsername !== undefined && { telegramUsername: cleanTgUsername }),
      ...(shouldSyncUsername && { telegramUsername: cleanNickname }),
      ...(avatarUrl !== undefined && { avatarUrl }),
      ...(phoneNumber !== undefined && { phoneNumber }),
      ...(user.role !== "SUPER_ADMIN" && role !== undefined && {
        role: role === "ADMIN" ? "ADMIN" : "EMPLOYEE",
      }),
      ...(branchId !== undefined && { branchId: branchId ? BigInt(branchId) : null }),
      ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      ...(workStartTime !== undefined && {
        workStartTime: new Date(`1970-01-01T${workStartTime}Z`),
      }),
      ...(workEndTime !== undefined && {
        workEndTime: new Date(`1970-01-01T${workEndTime}Z`),
      }),
      ...(gracePeriodMinutes !== undefined && {
        gracePeriodMinutes: parseInt(gracePeriodMinutes, 10),
      }),
    },
    include: { branch: true },
  });

  return res.status(200).json({
    id: updated.id.toString(),
    telegramId: updated.telegramId ? updated.telegramId.toString() : null,
    telegramUsername: updated.telegramUsername,
    inviteToken: updated.inviteToken,
    fullName: updated.fullName,
    nickname: updated.nickname,
    avatarUrl: updated.avatarUrl,
    role: updated.role,
    isActive: updated.isActive,
    phoneNumber: updated.phoneNumber,
    workStartTime: updated.workStartTime,
    workEndTime: updated.workEndTime,
    gracePeriodMinutes: updated.gracePeriodMinutes,
    branch: updated.branch
      ? { id: updated.branch.id.toString(), name: updated.branch.name }
      : null,
  });
}

/** DELETE /api/v1/admin/users/:id - xodimni deaktivatsiya qilish (ma'lumotlar o'chirmaydi) */
export async function deactivateUser(req: Request, res: Response) {
  const { id } = req.params;

  if (req.query.permanent === "true") {
    return deleteUserPermanently(req, res);
  }

  const user = await prisma.user.findUnique({ where: { id: BigInt(id) } });
  if (!user) {
    return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  }

  // O'zini o'zi deaktivatsiya qila olmasligi kerak
  if (req.user?.userId === id) {
    return res.status(400).json({ message: "O'z shaxsiy hisobingizni deaktivatsiya qila olmaysiz" });
  }

  // SUPER_ADMIN deaktivatsiya qilinmaydi
  if (user.role === "SUPER_ADMIN") {
    return res.status(403).json({ message: "Bosh Administratorni deaktivatsiya qilib bo'lmaydi" });
  }

  // Faqat SUPER_ADMIN boshqa ADMIN ni deaktivatsiya qila oladi
  if (user.role === "ADMIN" && req.user?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Faqat Bosh Administrator boshqa adminni deaktivatsiya qila oladi" });
  }

  await prisma.user.update({
    where: { id: BigInt(id) },
    data: { isActive: false },
  });

  return res.status(200).json({ message: "Foydalanuvchi deaktivatsiya qilindi" });
}

/** DELETE /api/v1/admin/users/:id/permanent - xodimni butunlay o'chirish */
export async function deleteUserPermanently(req: Request, res: Response) {
  const { id } = req.params;
  const targetId = BigInt(id);

  // Administrator o'z hisobini o'chirib yubormasligi uchun tekshiruv
  if (req.user && BigInt(req.user.userId) === targetId) {
    return res.status(400).json({ message: "O'z shaxsiy hisobingizni o'chirib yubora olmaysiz" });
  }

  const user = await prisma.user.findUnique({ where: { id: targetId } });
  if (!user) {
    return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  }

  // SUPER_ADMIN hech qachon o'chirilmaydi
  if (user.role === "SUPER_ADMIN") {
    return res.status(403).json({ message: "Bosh Administratorni o'chirish mumkin emas" });
  }

  // Faqat SUPER_ADMIN boshqa ADMIN ni o'chira oladi
  if (user.role === "ADMIN" && req.user?.role !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Faqat Bosh Administrator boshqa adminni o'chira oladi" });
  }

  // 1. Agar foydalanuvchi boshqa arizalarni review qilgan admin bo'lsa, reviewedBy ni tozalaymiz
  await prisma.leaveRequest.updateMany({
    where: { reviewedBy: targetId },
    data: { reviewedBy: null },
  });

  // 2. Foydalanuvchining davomat va arizalarini tozalaymiz
  await prisma.attendance.deleteMany({
    where: { userId: targetId },
  });

  await prisma.leaveRequest.deleteMany({
    where: { userId: targetId },
  });

  // 3. Foydalanuvchini bazadan butunlay o'chiramiz
  await prisma.user.delete({
    where: { id: targetId },
  });

  return res.status(200).json({ message: "Xodim tizimdan butunlay o'chirildi" });
}

/** GET /api/v1/admin/reports/export-excel?month=&year= */
export async function exportExcel(req: Request, res: Response) {
  const month = parseInt((req.query.month as string) || String(new Date().getMonth() + 1), 10);
  const year = parseInt((req.query.year as string) || String(new Date().getFullYear()), 10);

  const buffer = await generateMonthlyExcelReport(month, year);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="tabel_${year}_${month}.xlsx"`
  );
  return res.status(200).send(Buffer.from(buffer));
}

/** POST /api/v1/admin/reports/send-telegram?month=&year= */
export async function sendExcelToTelegram(req: Request, res: Response) {
  const month = parseInt((req.query.month as string) || String(new Date().getMonth() + 1), 10);
  const year = parseInt((req.query.year as string) || String(new Date().getFullYear()), 10);

  const userId = BigInt(req.user!.userId);
  const adminUser = await prisma.user.findUnique({ where: { id: userId } });

  if (!adminUser || !adminUser.telegramId) {
    return res.status(400).json({ message: "Adminning Telegram ID si topilmadi" });
  }

  const buffer = await generateMonthlyExcelReport(month, year);
  const filename = `tabel_${year}_${String(month).padStart(2, "0")}.xlsx`;
  const caption = `📊 <b>InOffice Davomat Tabeli</b>\n🗓 Muddat: <b>${month}/${year}</b>\n\nFaylni yuklab olishingiz mumkin.`;

  const sent = await sendTelegramDocument(
    adminUser.telegramId.toString(),
    Buffer.from(buffer),
    filename,
    caption
  );

  if (!sent) {
    return res.status(500).json({ message: "Telegram bot orqali yuborishda xatolik yuz berdi" });
  }

  return res.status(200).json({ message: "Tabel muvaffaqiyatli Telegram botingizga yuborildi!" });
}

/** GET /api/v1/admin/leave-requests?status=PENDING */
export async function listLeaveRequests(req: Request, res: Response) {
  const { status } = req.query;
  const requests = await prisma.leaveRequest.findMany({
    where: status ? { status: status as any } : undefined,
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return res.status(200).json(
    requests.map((r) => ({
      id: r.id.toString(),
      employee: r.user.fullName,
      employeeTelegramId: r.user.telegramId ? r.user.telegramId.toString() : "",
      requestType: r.requestType,
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      rejectionReason: r.rejectionReason,
      documentUrl: r.documentUrl,
      status: r.status,
    }))
  );
}

/** PATCH /api/v1/admin/leave-requests/:id - tasdiqlash yoki rad etish */
export async function reviewLeaveRequest(req: Request, res: Response) {
  const { id } = req.params;
  const { decision, reason } = req.body; // "APPROVED" | "REJECTED"
  const reviewerId = BigInt(req.user!.userId);

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return res.status(400).json({ message: "decision APPROVED yoki REJECTED bo'lishi kerak" });
  }

  const leaveRequest = await prisma.leaveRequest.update({
    where: { id: BigInt(id) },
    data: {
      status: decision,
      reviewedBy: reviewerId,
      rejectionReason: decision === "REJECTED" ? (reason?.trim() || null) : null,
    },
    include: { user: true },
  });

  // Xodimga Telegram orqali bildirishnoma yuborish
  const requestTypeLabels: Record<string, string> = {
    SICK: "Kasallik",
    VACATION: "Ta'til",
    PERSONAL: "Shaxsiy sabab",
  };
  const typeLabel = requestTypeLabels[leaveRequest.requestType] ?? leaveRequest.requestType;
  const startDate = new Date(leaveRequest.startDate).toLocaleDateString("uz-UZ");
  const endDate = new Date(leaveRequest.endDate).toLocaleDateString("uz-UZ");

  const reasonText = reason && reason.trim() ? `\n\n<b>Rad etish sababi:</b> ${reason.trim()}` : "";

  const messageText =
    decision === "APPROVED"
      ? `✅ <b>So'rovingiz tasdiqlandi!</b>\n\nTur: ${typeLabel}\nMuddat: ${startDate} — ${endDate}\n\nSiz ushbu davrda ishdan bo'sh (ta'tilda) hisoblanasiz.`
      : `❌ <b>So'rovingiz rad etildi.</b>\n\nTur: ${typeLabel}\nMuddat: ${startDate} — ${endDate}${reasonText}\n\nBatafsil ma'lumot uchun administratoringizga murojaat qiling.`;

  if (leaveRequest.user.telegramId) {
    await sendTelegramMessage(leaveRequest.user.telegramId.toString(), messageText);
  }

  return res.status(200).json({
    id: leaveRequest.id.toString(),
    status: leaveRequest.status,
    rejectionReason: leaveRequest.rejectionReason,
  });
}

/** GET /api/v1/admin/attendances/:attendanceId/movements */
export async function getAttendanceMovementsHandler(req: Request, res: Response) {
  const { attendanceId } = req.params;
  try {
    const movements = await getAttendanceMovements(BigInt(attendanceId));
    return res.status(200).json(movements);
  } catch (err) {
    return res.status(500).json({ message: "Harakatlar tarixini olishda xatolik" });
  }
}

/** GET /api/v1/admin/reports/monthly-stats?month=&year= */
export async function getMonthlyStats(req: Request, res: Response) {
  const month = parseInt((req.query.month as string) || String(new Date().getMonth() + 1), 10);
  const year = parseInt((req.query.year as string) || String(new Date().getFullYear()), 10);

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));

  const employees = await prisma.user.findMany({
    where: { isActive: true, role: "EMPLOYEE" },
    include: {
      branch: true,
      attendances: {
        where: { attendanceDate: { gte: start, lt: end } },
        orderBy: { attendanceDate: "asc" },
      },
    },
    orderBy: { fullName: "asc" },
  });

  const employeeSummaries = employees.map((emp) => {
    let presentDays = 0;
    let lateDays = 0;
    let absentDays = 0;
    let onLeaveDays = 0;
    let totalLateMinutes = 0;
    let totalWorkedMinutes = 0;
    let totalInOfficeMinutes = 0;
    let totalAwayMinutes = 0;

    const days = emp.attendances.map((a) => {
      if (a.status === "ON_TIME") {
        presentDays++;
      } else if (a.status === "LATE") {
        presentDays++;
        lateDays++;
        totalLateMinutes += a.lateMinutes || 0;
      } else if (a.status === "ABSENT") {
        absentDays++;
      } else if (a.status === "ON_LEAVE") {
        onLeaveDays++;
      }

      totalWorkedMinutes += a.workedMinutes || 0;
      totalInOfficeMinutes += a.inOfficeMinutes || 0;
      totalAwayMinutes += a.awayMinutes || 0;

      return {
        date: a.attendanceDate.toISOString().slice(0, 10),
        status: a.status,
        checkInTime: a.checkInTime ? a.checkInTime.toISOString() : null,
        checkOutTime: a.checkOutTime ? a.checkOutTime.toISOString() : null,
        lateMinutes: a.lateMinutes || 0,
        workedMinutes: a.workedMinutes || 0,
        inOfficeMinutes: a.inOfficeMinutes || 0,
        awayMinutes: a.awayMinutes || 0,
      };
    });

    const recordedCount = emp.attendances.length;
    const score = recordedCount > 0 ? Math.round((presentDays / recordedCount) * 100) : 100;

    return {
      userId: emp.id.toString(),
      fullName: emp.fullName,
      nickname: emp.nickname,
      branchName: emp.branch?.name || "-",
      presentDays,
      lateDays,
      absentDays,
      onLeaveDays,
      totalLateMinutes,
      totalWorkedMinutes,
      totalInOfficeMinutes,
      totalAwayMinutes,
      score,
      days,
    };
  });

  return res.status(200).json({
    month,
    year,
    employees: employeeSummaries,
  });
}

