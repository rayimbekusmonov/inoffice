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
import { hapticError, hapticSuccess, openTelegramLink } from "../telegram";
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

      <StatusCard
        isCheckedIn={!!today?.checkInTime}
        isCheckedOut={!!today?.checkOutTime}
        status={today?.status}
        onCheckIn={requestCheckIn}
        onCheckOut={handleCheckOut}
        loading={loading}
      />

      {/* Jonli lokatsiya holati kartasi */}
      {today?.checkInTime && !today?.checkOutTime && (
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                {today.isLiveActive && today.currentLocationStatus === "IN_OFFICE" ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </>
                ) : today.currentLocationStatus === "OUT_OF_OFFICE" ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
                )}
              </span>
              <p className="text-xs font-bold text-gray-800">{t("live_location_title")}</p>
            </div>

            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                today.isLiveActive && today.currentLocationStatus === "IN_OFFICE"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : today.currentLocationStatus === "OUT_OF_OFFICE"
                  ? "bg-rose-50 text-rose-700 border border-rose-200 animate-pulse"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              {today.isLiveActive && today.currentLocationStatus === "IN_OFFICE"
                ? t("live_location_active")
                : today.currentLocationStatus === "OUT_OF_OFFICE"
                ? t("live_location_out")
                : t("live_location_needed")}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500 pt-1 border-t border-gray-50">
            <span>
              {t("away_time")}: <b>{today.awayMinutes ?? 0} {t("minutes")}</b>
            </span>
            {(!today.isLiveActive || today.currentLocationStatus === "OUT_OF_OFFICE" || today.currentLocationStatus === "STOPPED") && (
              <button
                type="button"
                onClick={() => {
                  const tgWebApp = (window as any).Telegram?.WebApp;
                  const botUsername = (tgWebApp?.initDataUnsafe?.bot?.username || "in_office_bot").replace(/^@/, "");
                  openTelegramLink(`https://t.me/${botUsername}`);
                }}
                className="text-[11px] text-blue-600 font-semibold hover:underline flex items-center gap-1"
              >
                <span>{t("send_live_location_btn")}</span>
                <span>→</span>
              </button>
            )}
          </div>
        </div>
      )}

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
