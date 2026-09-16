import { useEffect, useState } from "react";
import { getColleagues, ColleagueItem } from "../api/endpoints";
import { openTelegramLink, openExternalLink } from "../telegram";
import { useLanguage } from "../i18n/LanguageContext";
import {
  IconUsers,
  IconSearch,
  IconRefresh,
  IconMapPin,
  IconSun,
  IconCheck,
  IconClose,
  IconMessageSquare,
  IconPhone,
  IconCopy,
  IconInfo,
} from "../components/Icons";

export default function TeamDirectory() {
  const { t } = useLanguage();
  const [colleagues, setColleagues] = useState<ColleagueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "IN_OFFICE" | "ON_LEAVE" | "OUT_OF_OFFICE">("ALL");

  // Aloqa modali uchun tanlangan xodim
  const [selectedColleague, setSelectedColleague] = useState<ColleagueItem | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getColleagues();
      setColleagues(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const total = colleagues.length;
  const inOfficeCount = colleagues.filter((c) => c.status === "IN_OFFICE").length;
  const onLeaveCount = colleagues.filter((c) => c.status === "ON_LEAVE").length;
  const outCount = colleagues.filter((c) => c.status === "OUT_OF_OFFICE").length;

  const filtered = colleagues.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.fullName.toLowerCase().includes(q) ||
      (c.nickname && c.nickname.toLowerCase().includes(q)) ||
      (c.telegramUsername && c.telegramUsername.toLowerCase().includes(q)) ||
      c.branchName.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filter === "IN_OFFICE") return c.status === "IN_OFFICE";
    if (filter === "ON_LEAVE") return c.status === "ON_LEAVE";
    if (filter === "OUT_OF_OFFICE") return c.status === "OUT_OF_OFFICE";
    return true;
  });

  function getValidTelegramUsername(c: ColleagueItem): string | null {
    const raw = (c.telegramUsername || c.nickname || "").trim().replace(/^@+/, "");
    if (
      raw &&
      raw.length >= 3 &&
      !raw.includes(" ") &&
      !raw.includes("/") &&
      raw.toLowerCase() !== "user"
    ) {
      return raw;
    }
    return null;
  }

  function handleOpenTelegram(c: ColleagueItem, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    const username = getValidTelegramUsername(c);
    if (username) {
      openTelegramLink(`https://t.me/${username}`);
      return;
    }

    // Agar username bo'lmasa, lekin telegramId bo'lsa:
    // DIQQAT: hech qachon 'https://t.me/user?id=...' qilib ochilmasin, chunki bu @user profilini ochadi!
    if (c.telegramId && c.telegramId !== "0") {
      openExternalLink(`tg://user?id=${c.telegramId}`);
      return;
    }

    if (c.phoneNumber) {
      handleCallPhone(c.phoneNumber);
      return;
    }

    alert(t("no_telegram_username_alert"));
  }

  function handleCallPhone(phoneNumber: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    openExternalLink(`tel:${phoneNumber}`);
  }

  function handleCopyPhone(phone: string) {
    navigator.clipboard?.writeText(phone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2500);
  }

  return (
    <div className="max-w-xl mx-auto p-4 pb-24 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            <IconUsers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">{t("team_title")}</h1>
            <p className="text-xs text-gray-500">{t("team_subtitle")}</p>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 active:scale-95 transition-all"
          title={t("refresh")}
        >
          <IconRefresh className={`w-4 h-4 ${loading ? "animate-spin text-indigo-600" : ""}`} />
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2">
        <div
          onClick={() => setFilter(filter === "IN_OFFICE" ? "ALL" : "IN_OFFICE")}
          className={`cursor-pointer p-3 rounded-2xl border transition-all text-center ${
            filter === "IN_OFFICE"
              ? "bg-emerald-50 border-emerald-300 ring-2 ring-emerald-400/20"
              : "bg-white border-gray-100 shadow-xs hover:border-gray-200"
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-semibold text-gray-600">{t("in_office")}</span>
          </div>
          <p className="text-lg font-bold text-emerald-600">{inOfficeCount}</p>
        </div>

        <div
          onClick={() => setFilter(filter === "ON_LEAVE" ? "ALL" : "ON_LEAVE")}
          className={`cursor-pointer p-3 rounded-2xl border transition-all text-center ${
            filter === "ON_LEAVE"
              ? "bg-purple-50 border-purple-300 ring-2 ring-purple-400/20"
              : "bg-white border-gray-100 shadow-xs hover:border-gray-200"
          }`}
        >
          <div className="flex items-center justify-center gap-1 mb-0.5">
            <IconSun className="w-3.5 h-3.5 text-purple-600" />
            <span className="text-[11px] font-semibold text-gray-600">{t("on_leave")}</span>
          </div>
          <p className="text-lg font-bold text-purple-600">{onLeaveCount}</p>
        </div>

        <div
          onClick={() => setFilter(filter === "OUT_OF_OFFICE" ? "ALL" : "OUT_OF_OFFICE")}
          className={`cursor-pointer p-3 rounded-2xl border transition-all text-center ${
            filter === "OUT_OF_OFFICE"
              ? "bg-gray-100 border-gray-300 ring-2 ring-gray-400/20"
              : "bg-white border-gray-100 shadow-xs hover:border-gray-200"
          }`}
        >
          <div className="flex items-center justify-center gap-1.5 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-gray-400 inline-block" />
            <span className="text-[11px] font-semibold text-gray-600">{t("out_of_office")}</span>
          </div>
          <p className="text-lg font-bold text-gray-600">{outCount}</p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <IconSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("search_team_placeholder")}
          className="w-full bg-white border border-gray-200 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-xs transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-2.5 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          >
            <IconClose className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5 text-xs no-scrollbar">
        <button
          onClick={() => setFilter("ALL")}
          className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
            filter === "ALL"
              ? "bg-gray-800 text-white"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          {t("all")} ({total})
        </button>
        <button
          onClick={() => setFilter("IN_OFFICE")}
          className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
            filter === "IN_OFFICE"
              ? "bg-emerald-600 text-white"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          {t("in_office")} ({inOfficeCount})
        </button>
        {onLeaveCount > 0 && (
          <button
            onClick={() => setFilter("ON_LEAVE")}
            className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
              filter === "ON_LEAVE"
                ? "bg-purple-600 text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {t("on_leave")} ({onLeaveCount})
          </button>
        )}
        <button
          onClick={() => setFilter("OUT_OF_OFFICE")}
          className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
            filter === "OUT_OF_OFFICE"
              ? "bg-gray-600 text-white"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          {t("out_of_office")} ({outCount})
        </button>
      </div>

      {/* Colleagues list */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2 text-gray-400">
          <IconRefresh className="w-7 h-7 animate-spin text-indigo-500" />
          <span className="text-xs">{t("loading")}</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 mx-auto mb-2 flex items-center justify-center">
            <IconSearch className="w-6 h-6" />
          </div>
          <p className="font-semibold text-gray-700 text-sm">{t("empty_not_found")}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedColleague(c)}
              className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs hover:border-indigo-200 hover:shadow-sm cursor-pointer transition-all flex items-center justify-between gap-3"
            >
              {/* Avatar + Info */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {c.avatarUrl ? (
                    <img
                      src={c.avatarUrl}
                      alt={c.fullName}
                      className="w-11 h-11 rounded-full object-cover border border-gray-200"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 text-white font-bold text-sm flex items-center justify-center">
                      {c.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {/* Status Indicator Dot */}
                  <span
                    className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      c.status === "IN_OFFICE"
                        ? "bg-emerald-500"
                        : c.status === "ON_LEAVE"
                        ? "bg-purple-500"
                        : "bg-gray-300"
                    }`}
                    title={
                      c.status === "IN_OFFICE"
                        ? t("in_office")
                        : c.status === "ON_LEAVE"
                        ? t("on_leave")
                        : t("out_of_office")
                    }
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-bold text-gray-800 text-xs sm:text-sm truncate">
                      {c.fullName}
                    </p>
                    {c.isSelf && (
                      <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.2 rounded">
                        {t("you")}
                      </span>
                    )}
                    {c.nickname && c.nickname.toLowerCase() !== "user" && (
                      <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded">
                        @{c.nickname.replace(/^@+/, "")}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-400 flex-wrap">
                    <span className="flex items-center gap-1 truncate">
                      <IconMapPin className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{c.branchName}</span>
                    </span>
                    {c.role === "SUPER_ADMIN" ? (
                      <span className="text-[10px] text-amber-800 font-semibold bg-amber-100/80 px-1.5 py-0.2 rounded border border-amber-300 inline-flex items-center gap-1 shadow-xs">
                        <span>👑</span>
                        <span>{t("super_admin")}</span>
                      </span>
                    ) : c.role === "ADMIN" ? (
                      <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/60">
                        {t("admin")}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Status Badge & Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {c.status === "IN_OFFICE" && (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    {t("in_office")}
                  </span>
                )}
                {c.status === "ON_LEAVE" && (
                  <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200 flex items-center gap-1">
                    <IconSun className="w-3 h-3" />
                    <span>{t("on_leave")}</span>
                  </span>
                )}
                {c.status === "OUT_OF_OFFICE" && (
                  <span className="text-[11px] font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-200">
                    {t("out_of_office")}
                  </span>
                )}

                {/* To'g'ridan-to'g'ri Telegram chat ochish tugmasi */}
                {!c.isSelf && (
                  <button
                    type="button"
                    onClick={(e) => handleOpenTelegram(c, e)}
                    className="w-9 h-9 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-95 text-sky-600 flex items-center justify-center transition-all shadow-xs"
                    title={t("write_in_telegram")}
                  >
                    <IconMessageSquare className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Aloqa / Contact Modal */}
      {selectedColleague && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setSelectedColleague(null)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-6 space-y-5 animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                {selectedColleague.avatarUrl ? (
                  <img
                    src={selectedColleague.avatarUrl}
                    alt={selectedColleague.fullName}
                    className="w-14 h-14 rounded-full object-cover border-2 border-indigo-100 shadow-sm"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 text-white font-bold text-xl flex items-center justify-center shadow-sm">
                    {selectedColleague.fullName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-gray-900 text-base">
                    {selectedColleague.fullName}
                  </h3>
                  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                    {selectedColleague.nickname && selectedColleague.nickname.toLowerCase() !== "user" && (
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        @{selectedColleague.nickname.replace(/^@+/, "")}
                      </span>
                    )}
                    <span className="text-xs text-gray-400">
                      {selectedColleague.branchName}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedColleague(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            {/* Status Card */}
            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-500 font-medium">{t("today_status_colon")}</span>
              {selectedColleague.status === "IN_OFFICE" && (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  {t("in_office")}
                </span>
              )}
              {selectedColleague.status === "ON_LEAVE" && (
                <span className="text-xs font-bold text-purple-700 bg-purple-100/70 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <IconSun className="w-3.5 h-3.5" />
                  {t("on_leave")}
                </span>
              )}
              {selectedColleague.status === "OUT_OF_OFFICE" && (
                <span className="text-xs font-medium text-gray-600 bg-gray-200/70 px-2.5 py-1 rounded-full">
                  {t("out_of_office")}
                </span>
              )}
            </div>

            {/* Aloqa Tugmalari */}
            <div className="space-y-2.5">
              {/* Telegramda yozish (bosh aloqa yo'li) */}
              <button
                type="button"
                onClick={() => handleOpenTelegram(selectedColleague)}
                className="w-full flex items-center justify-center gap-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:scale-[0.99] text-white font-semibold py-3.5 px-4 rounded-2xl shadow-lg shadow-sky-500/20 transition-all text-sm"
              >
                <IconMessageSquare className="w-5 h-5 text-white" />
                <span>{t("connect_telegram")}</span>
              </button>

              {/* Agar telefon raqami ixtiyoriy kiritilgan bo'lsa */}
              {selectedColleague.phoneNumber ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCallPhone(selectedColleague.phoneNumber!)}
                    className="flex-1 flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold py-3 px-3 rounded-2xl border border-emerald-200 transition-colors text-xs"
                  >
                    <IconPhone className="w-4 h-4 text-emerald-600" />
                    <span>{t("call_phone")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(selectedColleague.phoneNumber!)}
                    className="flex items-center justify-center gap-1.5 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium py-3 rounded-2xl border border-gray-200 transition-colors text-xs"
                  >
                    {copiedPhone ? (
                      <>
                        <IconCheck className="w-3.5 h-3.5 text-green-600" />
                        <span className="text-green-600 font-semibold">{t("copied")}</span>
                      </>
                    ) : (
                      <>
                        <IconCopy className="w-3.5 h-3.5 text-gray-500" />
                        <span>{t("copy")}</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-gray-400 text-center pt-1 flex items-center justify-center gap-1.5">
                  <IconInfo className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{t("phone_not_provided")}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
