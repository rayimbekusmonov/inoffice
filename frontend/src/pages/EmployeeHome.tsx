import { useEffect, useState } from "react";
import StatusCard from "../components/StatusCard";
import MonthCalendar from "../components/MonthCalendar";
import CameraCapture from "../components/CameraCapture";
import {
  checkIn,
  checkOut,
  getMySummary,
  AttendanceDay,
  ApprovedLeaveToday,
  ApprovedLeaveItem,
} from "../api/endpoints";
import { hapticError, hapticSuccess } from "../telegram";
import { IconSun } from "../components/Icons";
import { useLanguage } from "../i18n/LanguageContext";

const now = new Date();

export default function EmployeeHome() {
  const { t } = useLanguage();
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState<AttendanceDay[]>([]);
  const [today, setToday] = useState<AttendanceDay | null>(null);
  const [approvedLeaveToday, setApprovedLeaveToday] = useState<ApprovedLeaveToday | null>(null);
  const [approvedLeaves, setApprovedLeaves] = useState<ApprovedLeaveItem[]>([]);

  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  async function loadSummary() {
    const data = await getMySummary(month, year);
    setDays(data.days);
    setApprovedLeaveToday(data.approvedLeaveToday || null);
    setApprovedLeaves(data.approvedLeaves || []);
    const todayIso = now.toISOString().slice(0, 10);
    const todayRecord = data.days.find((d) => d.attendanceDate.slice(0, 10) === todayIso);
    setToday(todayRecord || null);
  }

  useEffect(() => {
    loadSummary().catch(() => setError(t("error_occurred")));
  }, []);

  function requestCheckIn() {
    setError(null);
    setShowCamera(true);
  }

  async function handleSelfieCaptured(blob: Blob) {
    setShowCamera(false);
    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await checkIn({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            selfie: blob,
          });
          hapticSuccess();
          await loadSummary();
        } catch (err: any) {
          hapticError();
          setError(err?.response?.data?.message || t("error_occurred"));
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError(t("gps_permission_denied"));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleCheckOut() {
    setLoading(true);
    setError(null);
    try {
      await checkOut();
      hapticSuccess();
      await loadSummary();
    } catch (err: any) {
      hapticError();
      setError(err?.response?.data?.message || t("error_occurred"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto p-4 pb-24 space-y-4">
      <h1 className="text-xl font-bold text-gray-800 mt-2">{t("my_attendance")}</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
          {error}
        </div>
      )}

      {/* Agar bugun tasdiqlangan ta'tilda bo'lsa va hali check-in qilmagan bo'lsa */}
      {approvedLeaveToday && !today?.checkInTime && (
        <div className="bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 border border-purple-200/80 rounded-2xl p-5 shadow-xs space-y-2.5 text-center">
          <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl mx-auto flex items-center justify-center shadow-xs">
            <IconSun className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="font-bold text-gray-800 text-base">{t("on_leave_today_title")}</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            {t("on_leave_today_desc")}
          </p>
          <div className="pt-2 text-xs font-semibold text-purple-700">
            {t("happy_day_off")}
          </div>
          <p className="text-[11px] text-gray-500 pt-1 border-t border-purple-100">
            {t("early_return_notice")}
          </p>
        </div>
      )}

      {/* Davomat holati kartasi (har doim ochiq: xodim ta'tilda bo'lsa ham ishga kelsa check-in qila oladi) */}
      <StatusCard
        isCheckedIn={!!today?.checkInTime}
        isCheckedOut={!!today?.checkOutTime}
        status={today?.status}
        onCheckIn={requestCheckIn}
        onCheckOut={handleCheckOut}
        loading={loading}
      />

      <div>
        <h2 className="text-sm font-semibold text-gray-500 mb-2">{t("this_month")}</h2>
        <MonthCalendar days={days} month={month} year={year} approvedLeaves={approvedLeaves} />
      </div>

      {showCamera && (
        <CameraCapture
          onCapture={handleSelfieCaptured}
          onCancel={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}
