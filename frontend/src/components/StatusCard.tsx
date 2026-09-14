import { useLanguage } from "../i18n/LanguageContext";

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
    ON_LEAVE: { label: t("on_leave"), color: "text-brand-600" },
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
          className="w-full py-5 rounded-2xl bg-ontime text-white text-xl font-bold shadow-md active:scale-95 transition disabled:opacity-50"
        >
          {loading ? t("submitting") : `✅ ${t("check_in")}`}
        </button>
      )}

      {isCheckedIn && !isCheckedOut && (
        <button
          onClick={onCheckOut}
          disabled={loading}
          className="w-full py-5 rounded-2xl bg-absent text-white text-xl font-bold shadow-md active:scale-95 transition disabled:opacity-50"
        >
          {loading ? t("submitting") : `🚪 ${t("check_out")}`}
        </button>
      )}

      {isCheckedIn && isCheckedOut && (
        <div className="py-5 rounded-2xl bg-gray-100 text-gray-600 font-medium">
          {t("day_completed")} ✔️
        </div>
      )}
    </div>
  );
}
