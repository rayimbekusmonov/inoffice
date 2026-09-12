import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { generateMonthlyExcelReport } from "../services/excel.service";

function startOfTodayUTC(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** GET /api/v1/admin/dashboard/today */
export async function dashboardToday(req: Request, res: Response) {
  const today = startOfTodayUTC();

  const total = await prisma.user.count({ where: { isActive: true, role: "EMPLOYEE" } });
  const attendancesToday = await prisma.attendance.findMany({
    where: { attendanceDate: today },
  });

  const present = attendancesToday.filter((a) => a.checkInTime !== null).length;
  const late = attendancesToday.filter((a) => a.status === "LATE").length;
  const absent = attendancesToday.filter((a) => a.status === "ABSENT").length;

  return res.status(200).json({ total, present, late, absent });
}

/** POST /api/v1/admin/branches */
export async function createBranch(req: Request, res: Response) {
  const { name, latitude, longitude, radiusMeters } = req.body;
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
    },
  });

  return res.status(201).json({
    id: branch.id.toString(),
    name: branch.name,
    latitude: branch.latitude,
    longitude: branch.longitude,
    radiusMeters: branch.radiusMeters,
  });
}

/** GET /api/v1/admin/branches */
export async function listBranches(_req: Request, res: Response) {
  const branches = await prisma.branch.findMany({ orderBy: { createdAt: "desc" } });
  return res.status(200).json(
    branches.map((b) => ({
      id: b.id.toString(),
      name: b.name,
      latitude: b.latitude,
      longitude: b.longitude,
      radiusMeters: b.radiusMeters,
    }))
  );
}

/** POST /api/v1/admin/users - yangi xodim profilini ochish va filialga biriktirish */
export async function createUser(req: Request, res: Response) {
  const {
    telegramId,
    fullName,
    phoneNumber,
    role,
    branchId,
    workStartTime,
    workEndTime,
    gracePeriodMinutes,
  } = req.body;

  if (!telegramId || !fullName) {
    return res.status(400).json({ message: "telegramId va fullName talab qilinadi" });
  }

  const user = await prisma.user.create({
    data: {
      telegramId: BigInt(telegramId),
      fullName,
      phoneNumber: phoneNumber ?? null,
      role: role === "ADMIN" ? "ADMIN" : "EMPLOYEE",
      branchId: branchId ? BigInt(branchId) : null,
      workStartTime: workStartTime
        ? new Date(`1970-01-01T${workStartTime}Z`)
        : undefined,
      workEndTime: workEndTime ? new Date(`1970-01-01T${workEndTime}Z`) : undefined,
      gracePeriodMinutes: gracePeriodMinutes ? parseInt(gracePeriodMinutes, 10) : undefined,
    },
  });

  return res.status(201).json({
    id: user.id.toString(),
    telegramId: user.telegramId.toString(),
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
      telegramId: u.telegramId.toString(),
      fullName: u.fullName,
      role: u.role,
      isActive: u.isActive,
      branch: u.branch ? { id: u.branch.id.toString(), name: u.branch.name } : null,
    }))
  );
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
      requestType: r.requestType,
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      status: r.status,
    }))
  );
}

/** PATCH /api/v1/admin/leave-requests/:id - tasdiqlash yoki rad etish */
export async function reviewLeaveRequest(req: Request, res: Response) {
  const { id } = req.params;
  const { decision } = req.body; // "APPROVED" | "REJECTED"
  const reviewerId = BigInt(req.user!.userId);

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return res.status(400).json({ message: "decision APPROVED yoki REJECTED bo'lishi kerak" });
  }

  const updated = await prisma.leaveRequest.update({
    where: { id: BigInt(id) },
    data: { status: decision, reviewedBy: reviewerId },
  });

  return res.status(200).json({ id: updated.id.toString(), status: updated.status });
}
