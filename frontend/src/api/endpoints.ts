import { apiClient } from "./client";

export type UserRole = "SUPER_ADMIN" | "ADMIN" | "EMPLOYEE";

export interface AuthUser {
  id: string;
  fullName: string;
  nickname?: string | null;
  telegramUsername?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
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

export interface UserProfile {
  id: string;
  telegramId: string;
  telegramUsername?: string | null;
  fullName: string;
  nickname: string | null;
  avatarUrl: string | null;
  phoneNumber: string | null;
  role: UserRole;
  workStartTime: string | null;
  workEndTime: string | null;
  gracePeriodMinutes: number;
  branch: { id: string; name: string; radiusMeters: number } | null;
}

export async function getProfile() {
  const { data } = await apiClient.get<UserProfile>("/user/profile");
  return data;
}

export async function updateProfile(payload: {
  fullName?: string;
  nickname?: string;
  phoneNumber?: string;
}) {
  const { data } = await apiClient.patch<UserProfile>("/user/profile", payload);
  return data;
}

export async function uploadAvatar(file: Blob) {
  const form = new FormData();
  form.append("avatar", file, "avatar.jpg");
  const { data } = await apiClient.post<{ message: string; avatarUrl: string }>(
    "/user/profile/avatar",
    form,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data;
}

export interface ColleagueItem {
  id: string;
  isSelf: boolean;
  fullName: string;
  nickname: string | null;
  avatarUrl: string | null;
  phoneNumber: string | null;
  telegramId: string;
  telegramUsername?: string | null;
  branchName: string;
  role: UserRole;
  status: "IN_OFFICE" | "OUT_OF_OFFICE" | "ON_LEAVE";
}

export async function getColleagues() {
  const { data } = await apiClient.get<ColleagueItem[]>("/user/colleagues");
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
  inOfficeMinutes?: number;
  awayMinutes?: number;
  isLiveActive?: boolean;
  currentLocationStatus?: string | null;
  lastLocationAt?: string | null;
  selfieUrl?: string | null;
}

export interface ApprovedLeaveToday {
  id: string;
  requestType: "SICK" | "VACATION" | "PERSONAL";
  startDate: string;
  endDate: string;
  reason: string | null;
}

export interface ApprovedLeaveItem {
  id: string;
  requestType: "SICK" | "VACATION" | "PERSONAL";
  startDate: string;
  endDate: string;
  reason: string | null;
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
    approvedLeaveToday?: ApprovedLeaveToday | null;
    approvedLeaves?: ApprovedLeaveItem[];
  }>("/attendance/my-summary", { params: { month, year } });
  return data;
}

export interface LeaveRequestItem {
  id: string;
  requestType: "SICK" | "VACATION" | "PERSONAL";
  startDate: string;
  endDate: string;
  reason: string | null;
  rejectionReason?: string | null;
  documentUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export async function getMyLeaveRequests() {
  const { data } = await apiClient.get<LeaveRequestItem[]>("/attendance/leave-requests");
  return data;
}

export async function submitLeaveRequest(payload: {
  requestType: "SICK" | "VACATION" | "PERSONAL";
  startDate: string;
  endDate: string;
  reason?: string;
  document?: File | Blob | null;
}) {
  const form = new FormData();
  form.append("requestType", payload.requestType);
  form.append("startDate", payload.startDate);
  form.append("endDate", payload.endDate);
  if (payload.reason) {
    form.append("reason", payload.reason);
  }
  if (payload.document) {
    form.append("document", payload.document);
  }

  const { data } = await apiClient.post("/attendance/leave-requests", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export interface TodayAttendanceRecord {
  id: string;
  fullName: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  phoneNumber: string | null;
  branchName: string;
  branchId: string | null;
  status: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  lateMinutes: number;
  selfieUrl: string | null;
  attendanceId?: string | null;
  inOfficeMinutes?: number;
  awayMinutes?: number;
  isLiveActive?: boolean;
  currentLocationStatus?: string | null;
  lastLocationAt?: string | null;
}

export interface AttendanceMovement {
  id: string;
  eventType: "EXIT" | "RETURN" | "STOPPED";
  recordedAt: string;
  distanceMeters?: number | null;
  durationMinutes?: number | null;
}

export async function getAttendanceMovements(attendanceId: string) {
  const { data } = await apiClient.get<AttendanceMovement[]>(`/admin/attendances/${attendanceId}/movements`);
  return data;
}

export interface DashboardTodayData {
  total: number;
  present: number;
  late: number;
  absent: number;
  onLeave: number;
  pendingLeavesCount: number;
  records: TodayAttendanceRecord[];
}

export async function getDashboardToday() {
  const { data } = await apiClient.get<DashboardTodayData>("/admin/dashboard/today");
  return data;
}

export interface Branch {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  workStartTime?: string | null;
  workEndTime?: string | null;
  gracePeriodMinutes?: number;
  employeeCount?: number;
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
  workStartTime?: string;
  workEndTime?: string;
  gracePeriodMinutes?: number;
}) {
  const { data } = await apiClient.post<Branch>("/admin/branches", payload);
  return data;
}

export async function updateBranch(
  id: string,
  payload: {
    name?: string;
    latitude?: number;
    longitude?: number;
    radiusMeters?: number;
    workStartTime?: string;
    workEndTime?: string;
    gracePeriodMinutes?: number;
  }
) {
  const { data } = await apiClient.patch<Branch>(`/admin/branches/${id}`, payload);
  return data;
}

export async function deleteBranch(id: string, transferToBranchId?: string) {
  const { data } = await apiClient.delete<{ message: string; transferredCount: number }>(
    `/admin/branches/${id}`,
    { data: { transferToBranchId } }
  );
  return data;
}

export interface AdminUser {
  id: string;
  telegramId?: string | null;
  telegramUsername?: string | null;
  inviteToken?: string | null;
  fullName: string;
  nickname?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  isActive: boolean;
  phoneNumber: string | null;
  workStartTime: string | null;
  workEndTime: string | null;
  gracePeriodMinutes: number;
  branch: { id: string; name: string } | null;
}

export async function listUsers(branchId?: string) {
  const { data } = await apiClient.get<AdminUser[]>("/admin/users", {
    params: branchId ? { branchId } : undefined,
  });
  return data;
}

export async function createUser(payload: {
  fullName: string;
  telegramId?: string;
  telegramUsername?: string;
  phoneNumber?: string;
  role?: UserRole;
  branchId?: string;
}) {
  const { data } = await apiClient.post<{
    id: string;
    telegramId: string | null;
    telegramUsername: string | null;
    inviteToken: string | null;
    fullName: string;
    role: string;
  }>("/admin/users", payload);
  return data;
}

export async function updateUser(
  id: string,
  payload: {
    fullName?: string;
    nickname?: string;
    avatarUrl?: string;
    phoneNumber?: string;
    role?: UserRole;
    branchId?: string | null;
    isActive?: boolean;
    workStartTime?: string;
    workEndTime?: string;
    gracePeriodMinutes?: number;
  }
) {
  const { data } = await apiClient.patch(`/admin/users/${id}`, payload);
  return data;
}

export async function deactivateUser(id: string) {
  const { data } = await apiClient.delete(`/admin/users/${id}`);
  return data;
}

export async function deleteUserPermanently(id: string) {
  const { data } = await apiClient.delete<{ message: string }>(`/admin/users/${id}/permanent`);
  return data;
}

/** Excel hisobotni JWT token bilan yuklab olish */
export async function downloadExcel(month: number, year: number, customName?: string): Promise<void> {
  const response = await apiClient.get("/admin/reports/export-excel", {
    params: { month, year },
    responseType: "blob",
  });

  const safeName = (customName || `tabel_${year}_${month}`).replace(/[^a-zA-Z0-9_\-а-яёА-ЯЁa-zA-Zа-яА-Я ]/g, "_");
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${safeName}.xlsx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/** Excel hisobotni to'g'ridan-to'g'ri Telegram bot orqali chatga yuborish (mobil telefonlar uchun ideal) */
export async function sendExcelToTelegram(month: number, year: number): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>("/admin/reports/send-telegram", null, {
    params: { month, year },
  });
  return data;
}

export interface LeaveRequestAdmin {
  id: string;
  employee: string;
  employeeTelegramId: string;
  requestType: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  rejectionReason?: string | null;
  documentUrl?: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export async function listLeaveRequestsAdmin(status?: string) {
  const { data } = await apiClient.get<LeaveRequestAdmin[]>("/admin/leave-requests", {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function reviewLeaveRequest(
  id: string,
  decision: "APPROVED" | "REJECTED",
  reason?: string
) {
  const { data } = await apiClient.patch(`/admin/leave-requests/${id}`, {
    decision,
    reason,
  });
  return data;
}

export interface MonthlyEmployeeDay {
  date: string;
  status: "ON_TIME" | "LATE" | "ABSENT" | "ON_LEAVE";
  checkInTime: string | null;
  checkOutTime: string | null;
  lateMinutes: number;
  workedMinutes: number;
  inOfficeMinutes: number;
  awayMinutes: number;
}

export interface MonthlyEmployeeSummary {
  userId: string;
  fullName: string;
  nickname?: string | null;
  branchName: string;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  onLeaveDays: number;
  totalLateMinutes: number;
  totalWorkedMinutes: number;
  totalInOfficeMinutes: number;
  totalAwayMinutes: number;
  score: number;
  days: MonthlyEmployeeDay[];
}

export interface MonthlyStatsResponse {
  month: number;
  year: number;
  employees: MonthlyEmployeeSummary[];
}

export async function getMonthlyStats(month: number, year: number) {
  const { data } = await apiClient.get<MonthlyStatsResponse>("/admin/reports/monthly-stats", {
    params: { month, year },
  });
  return data;
}


