import React, { useEffect, useState } from "react";
import { getColleagues, ColleagueItem } from "../api/endpoints";
import {
  IconUsers,
  IconSearch,
  IconRefresh,
  IconMapPin,
  IconSun,
} from "../components/Icons";

export default function TeamDirectory() {
  const [colleagues, setColleagues] = useState<ColleagueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "IN_OFFICE" | "ON_LEAVE" | "OUT_OF_OFFICE">("ALL");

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
      c.branchName.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filter === "IN_OFFICE") return c.status === "IN_OFFICE";
    if (filter === "ON_LEAVE") return c.status === "ON_LEAVE";
    if (filter === "OUT_OF_OFFICE") return c.status === "OUT_OF_OFFICE";
    return true;
  });

  return (
    <div className="max-w-xl mx-auto p-4 pb-24 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
            <IconUsers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">Bizning jamoa</h1>
            <p className="text-xs text-gray-500">Hamkasblar va bugungi holat</p>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 active:scale-95 transition-all"
          title="Yangilash"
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
            <span className="text-[11px] font-semibold text-gray-600">Ofisda</span>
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
            <span className="text-[11px] font-semibold text-gray-600">Ta'tilda</span>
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
          <div className="flex items-center justify-center gap-1 mb-0.5">
            <span className="text-xs">⚪</span>
            <span className="text-[11px] font-semibold text-gray-600">Ofisda emas</span>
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
          placeholder="Ism, taxallus yoki filial bo'yicha qidiruv..."
          className="w-full bg-white border border-gray-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-xs transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3.5 top-2.5 text-xs text-gray-400 hover:text-gray-600"
          >
            ✕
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
          Barchasi ({total})
        </button>
        <button
          onClick={() => setFilter("IN_OFFICE")}
          className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
            filter === "IN_OFFICE"
              ? "bg-emerald-600 text-white"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          Ofisda ({inOfficeCount})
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
            Ta'tilda ({onLeaveCount})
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
          Ofisda emas ({outCount})
        </button>
      </div>

      {/* Colleagues list */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-2 text-gray-400">
          <IconRefresh className="w-7 h-7 animate-spin text-indigo-500" />
          <span className="text-xs">Jamoa a'zolari yuklanmoqda...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 p-6 shadow-xs">
          <p className="text-2xl mb-2">🔍</p>
          <p className="font-semibold text-gray-700 text-sm">Hech kim topilmadi</p>
          <p className="text-xs text-gray-400 mt-0.5">Qidiruv parametrlarini o'zgartirib ko'ring</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs hover:border-indigo-100 transition-all flex items-center justify-between gap-3"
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
                        ? "Ofisda"
                        : c.status === "ON_LEAVE"
                        ? "Ta'tilda"
                        : "Ofisda emas"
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
                        Siz
                      </span>
                    )}
                    {c.nickname && (
                      <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                        @{c.nickname}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-400 flex-wrap">
                    <span className="flex items-center gap-1 truncate">
                      <IconMapPin className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{c.branchName}</span>
                    </span>
                    {c.role === "ADMIN" && (
                      <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/60">
                        Admin
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Badge & Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {c.status === "IN_OFFICE" && (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Ofisda
                  </span>
                )}
                {c.status === "ON_LEAVE" && (
                  <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200 flex items-center gap-1">
                    <IconSun className="w-3 h-3" />
                    <span>Ta'tilda</span>
                  </span>
                )}
                {c.status === "OUT_OF_OFFICE" && (
                  <span className="text-[11px] font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-200">
                    Ofisda emas
                  </span>
                )}

                {/* Quick Telegram message button */}
                {c.telegramId && !c.isSelf && (
                  <a
                    href={`tg://user?id=${c.telegramId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-600 flex items-center justify-center transition-colors shadow-xs"
                    title="Telegramda yozish"
                  >
                    💬
                  </a>
                )}

                {/* Quick Phone call button */}
                {c.phoneNumber && !c.isSelf && (
                  <a
                    href={`tel:${c.phoneNumber}`}
                    className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-600 flex items-center justify-center transition-colors shadow-xs"
                    title="Qo'ng'iroq qilish"
                  >
                    📞
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
