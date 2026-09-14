import { useEffect, useState } from "react";
import {
  submitLeaveRequest,
  getMyLeaveRequests,
  LeaveRequestItem,
} from "../api/endpoints";
import {
  IconLeave,
  IconCheck,
  IconClose,
  IconClock,
  IconFileText,
  IconPaperclip,
} from "../components/Icons";
import { useLanguage } from "../i18n/LanguageContext";

export default function LeaveRequestPage() {
  const { t, language } = useLanguage();
  const [requestType, setRequestType] = useState<"SICK" | "VACATION" | "PERSONAL">("SICK");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<LeaveRequestItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const typeLabels: Record<string, { label: string; color: string }> = {
    SICK: { label: t("sick_short"), color: "bg-red-50 text-red-700 border-red-200" },
    VACATION: { label: t("vacation_short"), color: "bg-purple-50 text-purple-700 border-purple-200" },
    PERSONAL: { label: t("personal_short"), color: "bg-blue-50 text-blue-700 border-blue-200" },
  };

  async function loadRequests() {
    try {
      const data = await getMyLeaveRequests();
      setMyRequests(data);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!startDate || !endDate) {
      setError(t("select_date_range"));
      return;
    }
    setSubmitting(true);
    try {
      await submitLeaveRequest({
        requestType,
        startDate,
        endDate,
        reason,
        document: documentFile,
      });
      setSubmitted(true);
      setStartDate("");
      setEndDate("");
      setReason("");
      setDocumentFile(null);
      await loadRequests();
      setTimeout(() => setSubmitted(false), 4000);
    } catch (err: any) {
      setError(err?.response?.data?.message || t("error_occurred"));
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(d: string) {
    return new Date(d).toLocaleDateString(language === "ru" ? "ru-RU" : "uz-UZ", {
      day: "numeric",
      month: "short",
    });
  }

  return (
    <div className="max-w-md mx-auto p-4 pb-24 space-y-5">
      <div className="flex items-center gap-2 mt-2">
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <IconLeave className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-gray-800">{t("leave_page_title")}</h1>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3">
          {error}
        </div>
      )}

      {submitted && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl p-4 text-center space-y-1.5 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <IconCheck className="w-5 h-5" />
          </div>
          <p className="font-bold text-sm text-emerald-900">{t("request_submitted_success")}</p>
          <p className="text-emerald-700">{t("admin_approval_wait")}</p>
        </div>
      )}

      {/* Ariza yuborish formasi */}
      <form onSubmit={handleSubmit} className="space-y-3.5 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <p className="text-sm font-semibold text-gray-700">{t("new_request")}</p>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">{t("leave_type")}</label>
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as any)}
            className="w-full border border-gray-200 rounded-xl p-3 text-xs bg-white outline-none focus:border-blue-500"
          >
            <option value="SICK">{t("sick_leave")}</option>
            <option value="VACATION">{t("vacation_leave")}</option>
            <option value="PERSONAL">{t("personal_leave")}</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{t("start_date")}</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">{t("end_date")}</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">{t("reason_label")}</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full border border-gray-200 rounded-xl p-3 text-xs outline-none focus:border-blue-500"
            placeholder={t("reason_placeholder")}
          />
        </div>

        {/* Hujjat / Spravka biriktirish */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-gray-500">
              {t("attach_document")}
            </label>
            {requestType === "SICK" && (
              <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                {t("sick_note_badge")}
              </span>
            )}
          </div>

          <div className="border border-dashed border-gray-300 rounded-xl p-3 bg-gray-50/50 hover:bg-gray-50 transition-colors">
            {documentFile ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <IconFileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-800 truncate">{documentFile.name}</p>
                    <p className="text-[10px] text-gray-400">
                      {(documentFile.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDocumentFile(null)}
                  className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1"
                >
                  {t("delete")}
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center cursor-pointer py-1.5">
                <span className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1.5">
                  <IconPaperclip className="w-3.5 h-3.5" />
                  <span>{t("upload_file_hint")}</span>
                </span>
                <span className="text-[10px] text-gray-400 mt-0.5">
                  {t("upload_file_subhint")}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setDocumentFile(f);
                  }}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {requestType === "SICK" && (
            <p className="text-[10px] text-gray-400 mt-1">
              {t("sick_note_hint")}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
        >
          {submitting ? t("submitting") : t("submit_request")}
        </button>
      </form>

      {/* Xodimning o'z arizalari tarixi */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-gray-700">{t("my_requests_history")}</h2>

        {myRequests.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-6 bg-white rounded-2xl border border-gray-100">
            {t("no_requests_yet")}
          </p>
        ) : (
          <div className="space-y-2.5">
            {myRequests.map((r) => {
              const type = typeLabels[r.requestType] ?? {
                label: r.requestType,
                color: "bg-gray-50 text-gray-700 border-gray-200",
              };

              return (
                <div key={r.id} className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${type.color}`}>
                        {type.label}
                      </span>
                      <p className="text-xs font-semibold text-gray-800 mt-1">
                        {formatDate(r.startDate)} — {formatDate(r.endDate)}
                      </p>
                    </div>

                    <div>
                      {r.status === "PENDING" && (
                        <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                          <IconClock className="w-3 h-3" />
                          <span>{t("status_pending")}</span>
                        </span>
                      )}
                      {r.status === "APPROVED" && (
                        <span className="text-[11px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-md border border-green-200 flex items-center gap-1">
                          <IconCheck className="w-3 h-3" />
                          <span>{t("status_approved")}</span>
                        </span>
                      )}
                      {r.status === "REJECTED" && (
                        <span className="text-[11px] font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200 flex items-center gap-1">
                          <IconClose className="w-3 h-3" />
                          <span>{t("status_rejected")}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {r.reason && (
                    <p className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded-lg">
                      "{r.reason}"
                    </p>
                  )}

                  {/* Biriktirilgan hujjat */}
                  {r.documentUrl && (
                    <div className="pt-0.5">
                      <a
                        href={r.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 px-2.5 py-1.5 rounded-xl border border-blue-200 transition-colors"
                      >
                        <IconPaperclip className="w-3.5 h-3.5" />
                        <span>{t("view_attached_doc")}</span>
                      </a>
                    </div>
                  )}

                  {/* Rad etish sababi */}
                  {r.status === "REJECTED" && r.rejectionReason && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-[11px] text-red-700">
                      <span className="font-bold block text-red-800 mb-0.5">{t("admin_rejection_reason")}:</span>
                      "{r.rejectionReason}"
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
