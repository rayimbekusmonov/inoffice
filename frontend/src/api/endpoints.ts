import { apiClient } from "./client";

export interface AuthUser {
  id: string;
  fullName: string;
  role: "ADMIN" | "EMPLOYEE";
  branch: { id: string; name: string } | null;
}

export async function telegramLogin(initData: string) {
  const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
    "/auth/telegram-login",
    { initData }
  );
  return data;
}

export async function checkIn(payload: {
  latitude: number;
  longitude: number;
  selfie: Blob;
}) {
  const form = new FormData();
  form.append("latitude", String(payload.latitude));
  form.append("longitude", String(payload.longitude));
  form.append("selfie", payload.selfie, "selfie.jpg");

  const { data } = await apiClient.post("/attendance/check-in", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function checkOut() {
  const { data } = await apiClient.post("/attendance/check-out");
  return data;
}

export interface AttendanceDay {
  id: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: "ON_TIME" | "LATE" | "EARLY_LEAVE" | "ABSENT" | "ON_LEAVE";
  lateMinutes: number;
  workedMinutes: number;
}

export async function getMySummary(month: number, year: number) {
  const { data } = await apiClient.get<{
    days: AttendanceDay[];
    totals: {
      totalLateMinutes: number;
      totalWorkedMinutes: number;
      totalWorkedHours: number;
      onTimeDays: number;
      lateDays: number;
      absentDays: number;
    };
  }>("/attendance/my-summary", { params: { month, year } });
  return data;
}

export async function submitLeaveRequest(payload: {
  requestType: "SICK" | "VACATION" | "PERSONAL";
  startDate: string;
  endDate: string;
  reason?: string;
}) {
  const { data } = await apiClient.post("/attendance/leave-requests", payload);
  return data;
}

export async function getDashboardToday() {
  const { data } = await apiClient.get<{
    total: number;
    present: number;
    late: number;
    absent: number;
  }>("/admin/dashboard/today");
  return data;
}

export interface Branch {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export async function listBranches() {
  const { data } = await apiClient.get<Branch[]>("/admin/branches");
  return data;
}

export async function createBranch(payload: {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
}) {
  const { data } = await apiClient.post("/admin/branches", payload);
  return data;
}

export interface AdminUser {
  id: string;
  telegramId: string;
  fullName: string;
  role: "ADMIN" | "EMPLOYEE";
  isActive: boolean;
  branch: { id: string; name: string } | null;
}

export async function listUsers(branchId?: string) {
  const { data } = await apiClient.get<AdminUser[]>("/admin/users", {
    params: branchId ? { branchId } : undefined,
  });
  return data;
}

export async function createUser(payload: {
  telegramId: string;
  fullName: string;
  phoneNumber?: string;
  role?: "ADMIN" | "EMPLOYEE";
  branchId?: string;
}) {
  const { data } = await apiClient.post("/admin/users", payload);
  return data;
}

export function getExportExcelUrl(month: number, year: number) {
  const base = import.meta.env.VITE_API_URL || "http://localhost:4000/api/v1";
  return `${base}/admin/reports/export-excel?month=${month}&year=${year}`;
}

export interface LeaveRequestAdmin {
  id: string;
  employee: string;
  requestType: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export async function listLeaveRequestsAdmin(status?: string) {
  const { data } = await apiClient.get<LeaveRequestAdmin[]>("/admin/leave-requests", {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function reviewLeaveRequest(id: string, decision: "APPROVED" | "REJECTED") {
  const { data } = await apiClient.patch(`/admin/leave-requests/${id}`, { decision });
  return data;
}
