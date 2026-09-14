import { AttendanceDay } from "../api/endpoints";
import { useLanguage } from "../i18n/LanguageContext";

interface Props {
  days: AttendanceDay[];
  month: number;
  year: number;
}

const STATUS_COLOR: Record<string, string> = {
  ON_TIME: "bg-ontime",
  LATE: "bg-late",
  EARLY_LEAVE: "bg-late",
  ABSENT: "bg-absent",
  ON_LEAVE: "bg-brand-500",
};

export default function MonthCalendar({ days, month, year }: Props) {
  const { t } = useLanguage();
  const daysInMonth = new Date(year, month, 0).getDate();
  const byDate = new Map(days.map((d) => [d.attendanceDate.slice(0, 10), d]));

  const cells = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const record = byDate.get(iso);
    return { dayNum, record };
  });

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm">
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map(({ dayNum, record }) => (
          <div
            key={dayNum}
            className={`aspect-square rounded-lg flex items-center justify-center text-xs font-semibold text-white ${
              record ? STATUS_COLOR[record.status] || "bg-gray-200" : "bg-gray-100 !text-gray-400"
            }`}
            title={record?.status ? (record.status === "ON_TIME" ? t("on_time") : record.status === "LATE" ? t("late") : t("absent")) : t("no_data")}
          >
            {dayNum}
          </div>
        ))}
      </div>
      <div className="flex gap-4 mt-4 text-xs text-gray-500 flex-wrap">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-ontime inline-block" /> {t("on_time")}</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-late inline-block" /> {t("late")}</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-absent inline-block" /> {t("absent")}</span>
      </div>
    </div>
  );
}
