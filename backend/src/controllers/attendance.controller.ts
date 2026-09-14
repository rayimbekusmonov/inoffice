import { Request, Response } from "express";
import { prisma } from "../config/prisma";
import { saveDocument } from "../services/storage.service";
import {
  performCheckIn,
  performCheckOut,
  getMySummary,
  CheckInError,
} from "../services/attendance.service";

export async function checkIn(req: Request, res: Response) {
  try {
    const userId = BigInt(req.user!.userId);
    const { latitude, longitude } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ message: "latitude va longitude talab qilinadi" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Selfie (rasm) talab qilinadi" });
    }

    const attendance = await performCheckIn({
      userId,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      selfieBuffer: req.file.buffer,
      selfieOriginalName: req.file.originalname,
    });

    return res.status(200).json({
      message: "Check-in muvaffaqiyatli",
      status: attendance.status,
      lateMinutes: attendance.lateMinutes,
      checkInTime: attendance.checkInTime,
    });
  } catch (err) {
    if (err instanceof CheckInError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: "Ichki server xatoligi" });
  }
}

export async function checkOut(req: Request, res: Response) {
  try {
    const userId = BigInt(req.user!.userId);
    const attendance = await performCheckOut(userId);
    return res.status(200).json({
      status: "SUCCESS",
      workedMinutes: attendance.workedMinutes,
      finalStatus: attendance.status,
    });
  } catch (err) {
    if (err instanceof CheckInError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: "Ichki server xatoligi" });
  }
}

export async function mySummary(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);
  const month = parseInt((req.query.month as string) || String(new Date().getMonth() + 1), 10);
  const year = parseInt((req.query.year as string) || String(new Date().getFullYear()), 10);

  const summary = await getMySummary(userId, month, year);
  return res.status(200).json(summary);
}

/** POST /api/v1/attendance/leave-requests - xodim ruxsat so'rovi yuboradi */
export async function createLeaveRequest(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);
  const { requestType, startDate, endDate, reason } = req.body;

  if (!requestType || !startDate || !endDate) {
    return res
      .status(400)
      .json({ message: "requestType, startDate va endDate talab qilinadi" });
  }

  let documentUrl: string | null = null;
  if (req.file) {
    try {
      documentUrl = await saveDocument(
        req.file.buffer,
        req.file.originalname,
        userId.toString()
      );
    } catch (err: any) {
      console.error("Hujjat yuklashda xatolik:", err);
      return res.status(500).json({ message: "Hujjatni saqlashda xatolik yuz berdi" });
    }
  }

  const leave = await prisma.leaveRequest.create({
    data: {
      userId,
      requestType,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason: reason ?? null,
      documentUrl,
    },
  });

  return res.status(201).json({
    id: leave.id.toString(),
    status: leave.status,
    documentUrl: leave.documentUrl,
    message: "Ruxsat so'rovi yuborildi",
  });
}

/** GET /api/v1/attendance/leave-requests - xodimning o'z so'rovlari tarixi */
export async function myLeaveRequests(req: Request, res: Response) {
  const userId = BigInt(req.user!.userId);
  const requests = await prisma.leaveRequest.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return res.status(200).json(
    requests.map((r) => ({
      id: r.id.toString(),
      requestType: r.requestType,
      startDate: r.startDate,
      endDate: r.endDate,
      reason: r.reason,
      rejectionReason: r.rejectionReason,
      documentUrl: r.documentUrl,
      status: r.status,
      createdAt: r.createdAt,
    }))
  );
}
