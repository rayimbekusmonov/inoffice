import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getDashboardToday,
  downloadExcel,
  sendExcelToTelegram,
  getAttendanceMovements,
  getMonthlyStats,
  DashboardTodayData,
  TodayAttendanceRecord,
  AttendanceMovement,
  MonthlyStatsResponse,
  MonthlyEmployeeSummary,
} from "../api/endpoints";
import {
  IconDashboard,
  IconRefresh,
  IconSearch,
  IconSun,
  IconMapPin,
  IconUser,
  IconFileSpreadsheet,
  IconClose,
  IconClock,
} from "../components/Icons";
import { useLanguage } from "../i18n/LanguageContext";
import { useAdminMode } from "../context/AdminModeContext";

const now = new Date();
const MONTHS_UZ = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];
const MONTHS_RU = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

export default function AdminDashboard() {
  const { t, language } = useLanguage();
  const { setAdminMode } = useAdminMode();
  const [data, setData] = useState<DashboardTodayData | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"ALL" | "PRESENT" | "LATE" | "ABSENT" | "LEAVE">("ALL");

  const [downloading, setDownloading] = useState(false);
  const [sendingToTelegram, setSendingToTelegram] = useState(false);
  const [telegramSuccess, setTelegramSuccess] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Harakatlar modali
  const [selectedRecordForMovements, setSelectedRecordForMovements] = useState<TodayAttendanceRecord | null>(null);
  const [movements, setMovements] = useState<AttendanceMovement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);

  const months = language === "ru" ? MONTHS_RU : MONTHS_UZ;

  // Excel sozlamalari
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [fileName, setFileName] = useState(
    `davomat_${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, "0")}`
  );

  const [monthlyStats, setMonthlyStats] = useState<MonthlyStatsResponse | null>(null);
  const [loadingMonthlyStats, setLoadingMonthlyStats] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await getDashboardToday();
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function loadMonthlyStats(m: number, y: number) {
    setLoadingMonthlyStats(true);
    try {
      const res = await getMonthlyStats(m, y);
      setMonthlyStats(res);
    } catch {
      // ignore
    } finally {
      setLoadingMonthlyStats(false);
    }
  }

  useEffect(() => {
    loadData();
    loadMonthlyStats(selectedMonth, selectedYear);
  }, []);

  function handleMonthChange(month: number) {
    setSelectedMonth(month);
    setFileName(`davomat_${selectedYear}_${String(month).padStart(2, "0")}`);
    loadMonthlyStats(month, selectedYear);
  }
  function handleYearChange(year: number) {
    setSelectedYear(year);
    setFileName(`davomat_${year}_${String(selectedMonth).padStart(2, "0")}`);
    loadMonthlyStats(selectedMonth, year);
  }

  async function handleExcelDownload() {
    setDownloading(true);
    setDownloadError(null);
    setTelegramSuccess(null);
    try {
      const customName = fileName.trim() || `davomat_${selectedYear}_${selectedMonth}`;
      await downloadExcel(selectedMonth, selectedYear, customName);
    } catch {
      setDownloadError(t("error_occurred"));
    } finally {
      setDownloading(false);
    }
  }

  async function handleSendTelegram() {
    setSendingToTelegram(true);
    setTelegramSuccess(null);
    setDownloadError(null);
    try {
      const res = await sendExcelToTelegram(selectedMonth, selectedYear);
      setTelegramSuccess(
        res.message ||
          (language === "ru"
            ? "Табель успешно отправлен в ваш Telegram чат!"
            : "Tabel muvaffaqiyatli Telegram botingizga yuborildi!")
      );
    } catch (err: any) {
      setDownloadError(
        err?.response?.data?.message ||
          (language === "ru"
            ? "Ошибка при отправке в Telegram"
            : "Telegram botga yuborishda xatolik yuz berdi")
      );
    } finally {
      setSendingToTelegram(false);
    }
  }

  // Filtr va qidiruv
  const records = data?.records || [];
  const filteredRecords = records.filter((r) => {
    const matchesSearch =
      r.fullName.toLowerCase().includes(search.toLowerCase()) ||
      r.branchName.toLowerCase().includes(search.toLowerCase()) ||
      (r.nickname && r.nickname.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeTab === "PRESENT") return r.checkInTime !== null;
    if (activeTab === "LATE") return r.status === "LATE";
    if (activeTab === "ABSENT") return r.status === "ABSENT" || (r.checkInTime === null && r.status !== "ON_LEAVE");
    if (activeTab === "LEAVE") return r.status === "ON_LEAVE";
    return true;
  });

  const total = data?.total || 0;
  const present = data?.present || 0;
  const late = data?.late || 0;
  const absent = data?.absent || 0;
  const onLeave = data?.onLeave || 0;
  const pendingLeaves = data?.pendingLeavesCount || 0;

  const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;
  const years = [now.getFullYear() - 1, now.getFullYear()];

  function formatTime(isoString: string | null) {
    if (!isoString) return "—";
    const d = new Date(isoString);
    return d.toLocaleTimeString(language === "ru" ? "ru-RU" : "uz-UZ", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Tashkent",
    });
  }

  function formatDuration(mins?: number) {
    if (mins === undefined || mins === null || mins <= 0) return "0 " + t("minutes");
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hours > 0 && remainingMins > 0) {
      return `${hours} ${language === "ru" ? "ч" : "soat"} ${remainingMins} ${t("minutes")}`;
    }
    if (hours > 0) {
      return `${hours} ${language === "ru" ? "ч" : "soat"}`;
    }
    return `${remainingMins} ${t("minutes")}`;
  }

  async function handleOpenMovements(r: TodayAttendanceRecord) {
    if (!r.attendanceId) return;
    setSelectedRecordForMovements(r);
    setLoadingMovements(true);
    try {
      const movementsData = await getAttendanceMovements(r.attendanceId);
      setMovements(movementsData);
    } catch {
      setMovements([]);
    } finally {
      setLoadingMovements(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4 pb-24 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <IconDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800 leading-tight">{t("today_status")}</h1>
            <p className="text-xs text-gray-400">
              {now.toLocaleDateString(language === "ru" ? "ru-RU" : "uz-UZ", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAdminMode("EMPLOYEE")}
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-100 px-3 py-2 rounded-xl shadow-xs active:scale-95 transition-all"
            title={t("my_attendance_btn")}
          >
            <IconUser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t("my_attendance_btn")}</span>
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-2 rounded-xl shadow-xs hover:bg-gray-50 active:scale-95 transition-all disabled:opacity-60"
          >
            <IconRefresh className={`w-3.5 h-3.5 text-blue-600 ${loading ? "animate-spin" : ""}`} />
            <span>{t("refresh")}</span>
          </button>
        </div>
      </div>

      {/* Kutilayotgan ta'til arizalari ogohlantirish banneri */}
      {pendingLeaves > 0 && (
        <Link
          to="/leave-requests"
          className="flex items-center justify-between bg-amber-500/10 border border-amber-500/20 rounded-2xl p-3.5 hover:bg-amber-500/15 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-sm">
              {pendingLeaves}
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900">{t("new_leave_requests_title")}</p>
              <p className="text-[11px] text-amber-700">{pendingLeaves} {t("employees_waiting_approval")}</p>
            </div>
          </div>
          <span className="text-xs font-semibold text-amber-800 bg-white/80 px-2.5 py-1 rounded-lg">
            {t("see_more")}
          </span>
        </Link>
      )}

      {/* Statistika kartalari */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white border border-gray-100 rounded-2xl p-3.5 shadow-sm">
          <p className="text-2xl font-black text-gray-800">{total}</p>
          <p className="text-xs text-gray-400 mt-0.5 font-medium">{t("total_employees")}</p>
        </div>
        <div className="bg-green-50/70 border border-green-200/60 rounded-2xl p-3.5 shadow-sm">
          <p className="text-2xl font-black text-green-700">{present}</p>
          <p className="text-xs text-green-600 mt-0.5 font-medium">{t("present_count")}</p>
        </div>
        <div className="bg-amber-50/70 border border-amber-200/60 rounded-2xl p-3.5 shadow-sm">
          <p className="text-2xl font-black text-amber-700">{late}</p>
          <p className="text-xs text-amber-600 mt-0.5 font-medium">{t("late_count")}</p>
        </div>
        <div className="bg-red-50/70 border border-red-200/60 rounded-2xl p-3.5 shadow-sm">
          <p className="text-2xl font-black text-red-600">{absent}</p>
          <p className="text-xs text-red-500 mt-0.5 font-medium">{t("absent_count")}</p>
        </div>
      </div>

      {/* Davomat ko'rsatkichi progress bar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2">
        <div className="flex justify-between items-center text-xs font-semibold">
          <span className="text-gray-700">{t("attendance_rate_label")}: {attendanceRate}%</span>
          <span className="text-gray-400">{present} / {total} {t("employees")}</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-2.5 rounded-full transition-all duration-500 ${
              attendanceRate >= 80 ? "bg-green-500" : attendanceRate >= 50 ? "bg-amber-500" : "bg-red-500"
            }`}
            style={{ width: `${attendanceRate}%` }}
          />
        </div>
        {onLeave > 0 && (
          <p className="text-[11px] text-gray-400 flex items-center gap-1 pt-1">
            <IconSun className="w-3.5 h-3.5 text-amber-500" />
            <span>{onLeave} {t("today_employees_on_leave")}</span>
          </p>
        )}
      </div>

      {/* Jonli monitoring / Real-time feed */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span>{t("live_monitoring")}</span>
          </h2>
          <span className="text-xs text-gray-400">{filteredRecords.length} {t("employees_count")}</span>
        </div>

        {/* Qidiruv */}
        <div className="relative">
          <IconSearch className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("search_admin_placeholder")}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl outline-none focus:border-blue-500 bg-gray-50/50"
          />
        </div>

        {/* Filter tablari */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
              activeTab === "ALL" ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("all")} ({records.length})
          </button>
          <button
            onClick={() => setActiveTab("PRESENT")}
            className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
              activeTab === "PRESENT" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("present_count")} ({present})
          </button>
          <button
            onClick={() => setActiveTab("LATE")}
            className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
              activeTab === "LATE" ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("late_count")} ({late})
          </button>
          <button
            onClick={() => setActiveTab("ABSENT")}
            className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
              activeTab === "ABSENT" ? "bg-red-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t("absent_count")}
          </button>
          {onLeave > 0 && (
            <button
              onClick={() => setActiveTab("LEAVE")}
              className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
                activeTab === "LEAVE" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {t("on_leave")} ({onLeave})
            </button>
          )}
        </div>

        {/* Xodimlar ro'yxati */}
        <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto pr-1">
          {filteredRecords.length === 0 ? (
            <p className="text-center text-xs text-gray-400 py-6">{t("no_matching_employees")}</p>
          ) : (
            filteredRecords.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {r.avatarUrl ? (
                    <img
                      src={r.avatarUrl}
                      alt={r.fullName}
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-200 shadow-xs"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                      {r.fullName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <p className="text-xs font-bold text-gray-800 truncate">{r.fullName}</p>
                      {r.nickname && (
                        <span className="text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-100 shrink-0">
                          @{r.nickname}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400 flex items-center gap-1 truncate">
                      <IconMapPin className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{r.branchName}</span>
                    </p>

                    {/* Jonli lokatsiya status tugmasi */}
                    {r.checkInTime && (
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        {r.isLiveActive ? (
                          r.currentLocationStatus === "AWAY" ? (
                            <button
                              type="button"
                              onClick={() => handleOpenMovements(r)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-colors shadow-2xs animate-pulse cursor-pointer"
                              title={t("movements_history")}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              <span>{language === "ru" ? "Вне офиса" : "Ofisda emas"}</span>
                              {typeof r.awayMinutes === "number" && r.awayMinutes > 0 && (
                                <span className="text-rose-800 font-bold">({r.awayMinutes}m)</span>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenMovements(r)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
                              title={t("movements_history")}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <span>{language === "ru" ? "В офисе" : "Ofisda"}</span>
                              {typeof r.awayMinutes === "number" && r.awayMinutes > 0 && (
                                <span className="text-amber-600">({r.awayMinutes}m {language === "ru" ? "вне" : "tashq."})</span>
                              )}
                            </button>
                          )
                        ) : r.checkOutTime ? (
                          r.attendanceId ? (
                            <button
                              type="button"
                              onClick={() => handleOpenMovements(r)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 transition-colors shadow-2xs cursor-pointer"
                              title={t("movements_history")}
                            >
                              <IconClock className="w-2.5 h-2.5 text-gray-400" />
                              <span>{t("movements_history")}</span>
                              {typeof r.awayMinutes === "number" && r.awayMinutes > 0 && (
                                <span className="text-amber-600 font-medium">({r.awayMinutes}m {language === "ru" ? "вне" : "tashq."})</span>
                              )}
                            </button>
                          ) : null
                        ) : (
                          <button
                            type="button"
                            onClick={() => r.attendanceId && handleOpenMovements(r)}
                            disabled={!r.attendanceId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200 transition-colors cursor-pointer"
                            title={t("movements_history")}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                            <span>{language === "ru" ? "Геопозиция отключена" : "Lokatsiya kutilmoqda"}</span>
                            {typeof r.awayMinutes === "number" && r.awayMinutes > 0 && (
                              <span className="text-amber-600">({r.awayMinutes}m)</span>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {r.status === "ON_TIME" && (
                    <div>
                      <span className="text-[11px] font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-md border border-green-200">
                        {t("present_single")}: {formatTime(r.checkInTime)}
                      </span>
                      {r.checkOutTime && (
                        <p className="text-[10px] text-gray-400 mt-0.5">{t("checked_out_single")}: {formatTime(r.checkOutTime)}</p>
                      )}
                    </div>
                  )}

                  {r.status === "LATE" && (
                    <div>
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                        {t("late_single")} ({r.lateMinutes} {t("minutes")})
                      </span>
                      <p className="text-[10px] text-gray-400 mt-0.5">{formatTime(r.checkInTime)}</p>
                    </div>
                  )}

                  {r.status === "ON_LEAVE" && (
                    <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 flex items-center gap-1">
                      <IconSun className="w-3 h-3" />
                      <span>{t("on_leave")}</span>
                    </span>
                  )}

                  {r.status === "ABSENT" && (
                    <span className="text-[11px] font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200">
                      {t("absent")}
                    </span>
                  )}

                  {r.status === "PENDING_CHECKIN" && (
                    <span className="text-[11px] font-medium text-gray-400 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">
                      {t("status_pending")}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Oylik Faoliyat Tahlili va Tabel (Monthly Performance Hub) */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100/90 shadow-sm space-y-4">
        {/* Header & Month/Year Picker */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <IconFileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-800">
                {language === "ru" ? "Ежемесячный отчёт и статистика" : "Oylik Faoliyat va Tabel Tahlili"}
              </h2>
              <p className="text-[11px] text-gray-400">
                {months[selectedMonth - 1]} {selectedYear}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => handleMonthChange(Number(e.target.value))}
              className="border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs bg-gray-50/70 font-semibold text-gray-700 outline-none focus:border-emerald-500 transition-colors cursor-pointer"
            >
              {months.map((m, i) => (
                <option key={i + 1} value={i + 1}>{m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => handleYearChange(Number(e.target.value))}
              className="border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs bg-gray-50/70 font-semibold text-gray-700 outline-none focus:border-emerald-500 transition-colors cursor-pointer"
            >
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Xodimning Oylik Faoliyati Ko'rsatkichi (Executive Card) */}
        {loadingMonthlyStats ? (
          <div className="py-10 text-center text-xs text-gray-400">
            <span className="inline-block w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mb-2" />
            <p>{language === "ru" ? "Загрузка аналитики месяца..." : "Oylik statistika tahlil qilinmoqda..."}</p>
          </div>
        ) : monthlyStats?.employees && monthlyStats.employees.length > 0 ? (
          <div className="space-y-4">
            {monthlyStats.employees.map((emp) => {
              const inOfficeRatio =
                emp.totalWorkedMinutes > 0
                  ? Math.round((emp.totalInOfficeMinutes / emp.totalWorkedMinutes) * 100)
                  : 100;
              const awayRatio = 100 - inOfficeRatio;

              return (
                <div
                  key={emp.userId}
                  className="bg-gradient-to-br from-gray-50/80 via-white to-emerald-50/20 border border-gray-100 rounded-2xl p-4 space-y-3.5 shadow-2xs"
                >
                  {/* Xodim sarlavhasi va Intizom Indeksi */}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-800 text-sm">{emp.fullName}</span>
                        {emp.nickname && (
                          <span className="text-[11px] text-gray-400">(@{emp.nickname})</span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">{emp.branchName}</p>
                    </div>

                    {/* Intizom ko'rsatkichi */}
                    <div
                      className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                        emp.score >= 90
                          ? "bg-emerald-100/80 text-emerald-800 border border-emerald-200"
                          : emp.score >= 70
                          ? "bg-amber-100/80 text-amber-800 border border-amber-200"
                          : "bg-rose-100/80 text-rose-800 border border-rose-200"
                      }`}
                    >
                      <span>{emp.score}%</span>
                      <span className="text-[10px] font-medium">
                        {emp.score >= 90
                          ? (language === "ru" ? "Отлично" : "A'lo")
                          : emp.score >= 70
                          ? (language === "ru" ? "Хорошо" : "Yaxshi")
                          : (language === "ru" ? "Внимание" : "Past")}
                      </span>
                    </div>
                  </div>

                  {/* 4 ta Asosiy KPI blok */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-2.5">
                      <p className="text-lg font-black text-emerald-700">{emp.presentDays}</p>
                      <p className="text-[10px] font-semibold text-emerald-800/80">
                        {language === "ru" ? "Рабочих дней" : "Ishlangan kunlar"}
                      </p>
                    </div>

                    <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-2.5">
                      <p className="text-lg font-black text-amber-700">{emp.lateDays}</p>
                      <p className="text-[10px] font-semibold text-amber-800/80">
                        {language === "ru" ? "Опозданий" : "Kechikishlar"}
                      </p>
                      {emp.totalLateMinutes > 0 && (
                        <p className="text-[9px] text-amber-600 font-medium">
                          ~{emp.totalLateMinutes} {t("minutes")}
                        </p>
                      )}
                    </div>

                    <div className="bg-rose-50/60 border border-rose-100 rounded-xl p-2.5">
                      <p className="text-lg font-black text-rose-700">{emp.absentDays}</p>
                      <p className="text-[10px] font-semibold text-rose-800/80">
                        {language === "ru" ? "Пропусков" : "Kelmagan kunlar"}
                      </p>
                    </div>

                    <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-2.5">
                      <p className="text-lg font-black text-purple-700">{emp.onLeaveDays}</p>
                      <p className="text-[10px] font-semibold text-purple-800/80">
                        {language === "ru" ? "В отпуске" : "Ruxsat/Ta'til"}
                      </p>
                    </div>
                  </div>

                  {/* Ofis vs Tashqari Vaqt Balansi */}
                  <div className="bg-white/80 border border-gray-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-gray-700 flex items-center gap-1.5">
                        <IconClock className="w-3.5 h-3.5 text-blue-600" />
                        <span>{language === "ru" ? "Баланс рабочего времени" : "Ish vaqti taqsimoti"}</span>
                      </span>
                      <span className="text-gray-500 font-bold">
                        {formatDuration(emp.totalWorkedMinutes)}
                      </span>
                    </div>

                    {/* Progress strip */}
                    <div className="w-full bg-gray-100 rounded-full h-2.5 flex overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-500"
                        style={{ width: `${inOfficeRatio}%` }}
                        title={`Ofisda: ${inOfficeRatio}%`}
                      />
                      <div
                        className="bg-rose-400 h-full transition-all duration-500"
                        style={{ width: `${awayRatio}%` }}
                        title={`Tashqarida: ${awayRatio}%`}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[10px] font-medium text-gray-500 pt-0.5">
                      <span className="flex items-center gap-1 text-emerald-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        {language === "ru" ? "В офисе" : "Ofis hududida"}: {formatDuration(emp.totalInOfficeMinutes)} ({inOfficeRatio}%)
                      </span>
                      {emp.totalAwayMinutes > 0 && (
                        <span className="flex items-center gap-1 text-rose-700">
                          <span className="w-2 h-2 rounded-full bg-rose-400" />
                          {language === "ru" ? "Вне офиса" : "Tashqarida"}: {formatDuration(emp.totalAwayMinutes)} ({awayRatio}%)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Kunlik Mini-Status Lentasi (Oy bo'ylab) */}
                  {emp.days.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {language === "ru" ? "Хронология дней месяца" : "Oylik kunlar xronologiyasi"}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {emp.days.map((d) => (
                          <div
                            key={d.date}
                            title={`${d.date}: ${d.status}`}
                            className={`w-5 h-5 rounded-md text-[9px] font-bold flex items-center justify-center transition-transform hover:scale-125 cursor-default ${
                              d.status === "ON_TIME"
                                ? "bg-emerald-500 text-white shadow-2xs"
                                : d.status === "LATE"
                                ? "bg-amber-500 text-white shadow-2xs"
                                : d.status === "ON_LEAVE"
                                ? "bg-purple-500 text-white shadow-2xs"
                                : "bg-rose-500 text-white shadow-2xs"
                            }`}
                          >
                            {parseInt(d.date.slice(-2), 10)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-gray-400 bg-gray-50/60 rounded-2xl border border-dashed border-gray-200">
            <p>{language === "ru" ? "Нет записей посещаемости за этот месяц" : "Ushbu oy uchun hali davomat yozuvlari mavjud emas"}</p>
          </div>
        )}

        {/* Fayl nomi & Yuklab olish tugmasi */}
        <div className="pt-2 space-y-3">
          <div>
            <label className="text-[11px] text-gray-400 mb-1 block">{t("file_name_label")}</label>
            <input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder={t("file_name_placeholder")}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-emerald-500 bg-gray-50/50"
            />
          </div>

          {telegramSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-2xl flex items-center gap-2">
              <span className="text-base">✅</span>
              <span className="font-semibold">{telegramSuccess}</span>
            </div>
          )}

          {downloadError && (
            <p className="text-rose-500 text-xs bg-rose-50 p-2.5 rounded-xl border border-rose-200">
              {downloadError}
            </p>
          )}

          {/* Asosiy tugma: Telegram Bot orqali to'g'ridan-to'g'ri chatga olish */}
          <button
            id="telegram-export-btn"
            onClick={handleSendTelegram}
            disabled={sendingToTelegram}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
          >
            {sendingToTelegram ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{language === "ru" ? "Отправка в Telegram..." : "Telegram botga yuborilmoqda..."}</span>
              </>
            ) : (
              <>
                <span className="text-base">✈️</span>
                <span>
                  {language === "ru"
                    ? "Отправить табель в мой Telegram бот"
                    : "Telegram botimga yuborish (.xlsx)"}
                </span>
              </>
            )}
          </button>

          {/* Ikkinchi variant: Brauzer / Fayl orqali yuklab olish */}
          <button
            id="excel-download-btn"
            onClick={handleExcelDownload}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-700 font-semibold text-xs hover:bg-gray-100 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
          >
            {downloading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-gray-600 border-t-transparent rounded-full animate-spin" />
                <span>{t("loading")}</span>
              </>
            ) : (
              <>
                <IconFileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {language === "ru"
                    ? "Скачать файлом на устройство (для ПК)"
                    : "Qurilmaga fayl qilib yuklab olish (Kompyuter uchun)"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Harakatlar tarixi modali */}
      {selectedRecordForMovements && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
              <div>
                <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                  <span>{t("movements_history")}</span>
                  {selectedRecordForMovements.isLiveActive && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {selectedRecordForMovements.fullName} • {selectedRecordForMovements.branchName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecordForMovements(null)}
                className="w-8 h-8 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            {/* Summary stats */}
            <div className="p-4 bg-blue-50/40 border-b border-blue-100/50 grid grid-cols-2 gap-3 text-center">
              <div className="bg-white rounded-2xl p-3 border border-blue-100 shadow-2xs">
                <p className="text-[11px] text-gray-500">{t("in_office_time")}</p>
                <p className="text-base font-bold text-emerald-600 mt-0.5">
                  {formatDuration(selectedRecordForMovements.inOfficeMinutes)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-3 border border-blue-100 shadow-2xs">
                <p className="text-[11px] text-gray-500">{t("away_time")}</p>
                <p className="text-base font-bold text-rose-600 mt-0.5">
                  {formatDuration(selectedRecordForMovements.awayMinutes)}
                </p>
              </div>
            </div>

            {/* Movements timeline */}
            <div className="p-4 overflow-y-auto flex-1">
              {loadingMovements ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  <span className="inline-block w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                  <p>{t("loading")}</p>
                </div>
              ) : movements.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="w-10 h-10 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-2">
                    <IconMapPin className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-gray-700">{t("no_movements")}</p>
                  <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto">
                    {language === "ru"
                      ? "Сотрудник находился на территории офиса весь рабочий день"
                      : "Xodim ish vaqtida doimiy ofis hududida bo'lgan"}
                  </p>
                </div>
              ) : (
                <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                  {movements.map((m) => (
                    <div key={m.id} className="relative flex items-start justify-between gap-3 text-xs">
                      {/* Bullet */}
                      <div
                        className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                          m.eventType === "EXIT"
                            ? "bg-rose-500"
                            : m.eventType === "RETURN"
                            ? "bg-emerald-500"
                            : "bg-gray-400"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      </div>

                      <div>
                        <p className="font-bold text-gray-800">
                          {m.eventType === "EXIT" && (
                            <span className="text-rose-600">{t("movement_exit")}</span>
                          )}
                          {m.eventType === "RETURN" && (
                            <span className="text-emerald-600">{t("movement_return")}</span>
                          )}
                          {m.eventType === "STOPPED" && (
                            <span className="text-gray-600">{t("movement_stopped")}</span>
                          )}
                        </p>
                        {m.distanceMeters && m.distanceMeters > 0 ? (
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            ~{Math.round(m.distanceMeters)} {language === "ru" ? "м от офиса" : "m uzoqlikda"}
                          </p>
                        ) : null}
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                          {formatTime(m.recordedAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-gray-100 bg-gray-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRecordForMovements(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
