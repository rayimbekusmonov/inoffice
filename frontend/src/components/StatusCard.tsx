import { useLanguage } from "../i18n/LanguageContext";
import { IconLogIn, IconLogOut, IconCheck, IconRefresh } from "./Icons";

interface Props {
  isCheckedIn: boolean;
  isCheckedOut: boolean;
  status?: string | null;
  onCheckIn: () => void;
  onCheckOut: () => void;
  loading?: boolean;
}

export default function StatusCard({
  isCheckedIn,
  isCheckedOut,
  status,
  onCheckIn,
  onCheckOut,
  loading,
}: Props) {
  const { t } = useLanguage();

  const STATUS_LABELS: Record<string, { label: string; color: string }> = {
    ON_TIME: { label: t("on_time"), color: "text-ontime" },
    LATE: { label: t("late"), color: "text-late" },
    EARLY_LEAVE: { label: t("early_leave"), color: "text-late" },
    ABSENT: { label: t("absent"), color: "text-absent" },
    ON_LEAVE: { label: t("on_leave"), color: "text-purple-600" },
  };

  const statusInfo = status ? STATUS_LABELS[status] : null;

  return (
    <div className="rounded-3xl bg-white shadow-sm border border-gray-100 p-6 text-center">
      <p className="text-sm text-gray-500 mb-1">{t("today_status")}</p>
      {statusInfo && (
        <p className={`text-lg font-semibold mb-4 ${statusInfo.color}`}>
          {statusInfo.label}
        </p>
      )}

      {!isCheckedIn && (
        <button
          onClick={onCheckIn}
          disabled={loading}
          className="w-full py-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xl font-bold shadow-lg shadow-emerald-600/20 active:scale-95 transition flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {loading ? (
            <>
              <IconRefresh className="w-6 h-6 animate-spin" />
              <span>{t("submitting")}</span>
            </>
          ) : (
            <>
              <IconLogIn className="w-6 h-6" />
              <span>{t("check_in")}</span>
            </>
          )}
        </button>
      )}

      {isCheckedIn && !isCheckedOut && (
        <button
          onClick={onCheckOut}
          disabled={loading}
          className="w-full py-5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xl font-bold shadow-lg shadow-rose-600/20 active:scale-95 transition flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {loading ? (
            <>
              <IconRefresh className="w-6 h-6 animate-spin" />
              <span>{t("submitting")}</span>
            </>
          ) : (
            <>
              <IconLogOut className="w-6 h-6" />
              <span>{t("check_out")}</span>
            </>
          )}
        </button>
      )}

      {isCheckedIn && isCheckedOut && (
        <div className="py-5 rounded-2xl bg-gray-50 border border-gray-200/80 text-gray-700 font-semibold flex items-center justify-center gap-2">
          <span>{t("day_completed")}</span>
          <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <IconCheck className="w-4 h-4" />
          </span>
        </div>
      )}
    </div>
  );
}
