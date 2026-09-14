import { useEffect, useState } from "react";
import { LeaveRequestAdmin, listLeaveRequestsAdmin, reviewLeaveRequest } from "../api/endpoints";
import { IconLeave, IconCheck, IconClose } from "../components/Icons";

const typeLabels: Record<string, { label: string; color: string }> = {
  SICK: { label: "Kasallik", color: "bg-red-50 text-red-700 border-red-200" },
  VACATION: { label: "Ta'til", color: "bg-purple-50 text-purple-700 border-purple-200" },
  PERSONAL: { label: "Shaxsiy sabab", color: "bg-blue-50 text-blue-700 border-blue-200" },
};

export default function AdminLeaveRequests() {
  const [requests, setRequests] = useState<LeaveRequestAdmin[]>([]);
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const [loading, setLoading] = useState(false);

  // Rad etish modali
  const [rejectingRequest, setRejectingRequest] = useState<LeaveRequestAdmin | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await listLeaveRequestsAdmin(filter === "PENDING" ? "PENDING" : undefined);
      setRequests(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [filter]);

  async function handleApprove(id: string) {
    try {
      await reviewLeaveRequest(id, "APPROVED");
      await load();
    } catch {
      alert("Tasdiqlashda xatolik yuz berdi");
    }
  }

  function openRejectModal(r: LeaveRequestAdmin) {
    setRejectingRequest(r);
    setRejectReason("");
  }

  async function handleRejectSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectingRequest) return;
    setSubmitting(true);
    try {
      await reviewLeaveRequest(rejectingRequest.id, "REJECTED", rejectReason.trim() || undefined);
      setRejectingRequest(null);
      await load();
    } catch {
      alert("Rad etishda xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString("uz-UZ", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <div className="max-w-lg mx-auto p-4 pb-24 space-y-5">
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <IconLeave className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-gray-800">Ruxsat so'rovlari</h1>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setFilter("PENDING")}
            className={`px-3 py-1 rounded-lg transition-colors ${
              filter === "PENDING" ? "bg-white text-gray-800 shadow-xs" : "text-gray-500"
            }`}
          >
            Kutilmoqda
          </button>
          <button
            onClick={() => setFilter("ALL")}
            className={`px-3 py-1 rounded-lg transition-colors ${
              filter === "ALL" ? "bg-white text-gray-800 shadow-xs" : "text-gray-500"
            }`}
          >
            Barchasi
          </button>
        </div>
      </div>

      {requests.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="w-12 h-12 rounded-full bg-gray-50 text-gray-400 mx-auto flex items-center justify-center mb-2">
            <IconLeave className="w-6 h-6" />
          </div>
          <p className="font-semibold text-gray-700 text-sm">Hozircha so'rovlar yo'q</p>
          <p className="text-xs text-gray-400 mt-1">
            {filter === "PENDING" ? "Barcha arizalar ko'rib chiqilgan" : "Tizimda hali arizalar mavjud emas"}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {requests.map((r) => {
          const type = typeLabels[r.requestType] ?? {
            label: r.requestType,
            color: "bg-gray-50 text-gray-700 border-gray-200",
          };

          return (
            <div key={r.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">{r.employee}</h3>
                  <p className="text-xs text-gray-500 mt-0.5 font-medium">
                    📅 {formatDate(r.startDate)} — {formatDate(r.endDate)}
                  </p>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${type.color}`}>
                  {type.label}
                </span>
              </div>

              {r.reason && (
                <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-700">
                  <span className="font-semibold text-gray-500 block mb-0.5">Xodim izohi:</span>
                  "{r.reason}"
                </div>
              )}

              {/* Biriktirilgan tibbiy hujjat / spravka */}
              {r.documentUrl && (
                <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl shrink-0">📄</span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-900 truncate">
                        {r.requestType === "SICK" ? "Tibbiy ma'lumotnoma (095 / spravka)" : "Biriktirilgan hujjat"}
                      </p>
                      <p className="text-[10px] text-blue-600">Xodim tomonidan ilova qilingan</p>
                    </div>
                  </div>
                  <a
                    href={r.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 bg-white hover:bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 shadow-xs shrink-0 flex items-center gap-1 transition-colors"
                  >
                    <span>Hujjatni ko'rish</span>
                    <span>↗</span>
                  </a>
                </div>
              )}

              {r.rejectionReason && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
                  <span className="font-semibold text-red-800 block mb-0.5">Rad etish sababi:</span>
                  "{r.rejectionReason}"
                </div>
              )}

              {r.status === "PENDING" ? (
                <div className="flex gap-2 pt-1 border-t border-gray-100">
                  <button
                    onClick={() => handleApprove(r.id)}
                    className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                  >
                    <IconCheck className="w-4 h-4" />
                    <span>Tasdiqlash</span>
                  </button>
                  <button
                    onClick={() => openRejectModal(r)}
                    className="flex-1 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <IconClose className="w-4 h-4" />
                    <span>Rad etish</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-gray-100 flex justify-end">
                  {r.status === "APPROVED" && (
                    <span className="text-xs font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full">
                      ✓ Tasdiqlangan
                    </span>
                  )}
                  {r.status === "REJECTED" && (
                    <span className="text-xs font-semibold text-red-700 bg-red-50 px-3 py-1 rounded-full">
                      ✕ Rad etilgan
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Rad etish sababini kiritish modali */}
      {rejectingRequest && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-base">So'rovni rad etish</h2>
              <button
                onClick={() => setRejectingRequest(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-600">
              <b className="text-gray-800">{rejectingRequest.employee}</b> ning arizasini rad etmoqchisiz. Rad etish sababini kiriting (bu sabab xodimga yetkaziladi):
            </p>

            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">
                  Rad etish sababi (ixtiyoriy, lekin tavsiya etiladi)
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Masalan: Ushbu kunlarda loyiha topshirilishi kerak bo'lgani sababli hozircha ruxsat berilmaydi..."
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl p-3 text-xs outline-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectingRequest(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {submitting ? "Yuborilmoqda..." : "Rad etish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
