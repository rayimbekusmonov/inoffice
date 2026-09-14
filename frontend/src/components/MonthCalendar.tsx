import { AttendanceDay, ApprovedLeaveItem } from "../api/endpoints";
import { useLanguage } from "../i18n/LanguageContext";
import { IconPalm } from "./Icons";

interface Props {
  days: AttendanceDay[];
  month: number;
  year: number;
  approvedLeaves?: ApprovedLeaveItem[];
}

export default function MonthCalendar({ days, month, year, approvedLeaves }: Props) {
  const { t } = useLanguage();
  const daysInMonth = new Date(year, month, 0).getDate();
  const byDate = new Map(days.map((d) => [d.attendanceDate.slice(0, 10), d]));

  const cells = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    const record = byDate.get(iso);

    const isLeave = !!approvedLeaves?.some((l) => {
      const s = l.startDate.slice(0, 10);
      const e = l.endDate.slice(0, 10);
      return iso >= s && iso <= e;
    });

    return { dayNum, record, isLeave, iso };
  });

  return (
    <div className="rounded-2xl bg-white border border-gray-100 p-4 shadow-sm">
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map(({ dayNum, record, isLeave }) => {
          // Rangni aniqlash
          let cellStyle = "bg-gray-100 text-gray-400";
          let tooltip = t("no_data");
          let showPalm = false;

          if (record) {
            if (record.status === "ON_TIME") {
              cellStyle = "bg-emerald-500 text-white shadow-xs";
              tooltip = t("on_time");
            } else if (record.status === "LATE" || record.status === "EARLY_LEAVE") {
              cellStyle = "bg-amber-500 text-white shadow-xs";
              tooltip = t("late");
            } else if (record.status === "ON_LEAVE" || isLeave) {
              cellStyle = "bg-purple-600 text-white shadow-xs";
              tooltip = t("on_leave");
              showPalm = true;
            } else if (record.status === "ABSENT") {
              cellStyle = "bg-rose-500 text-white shadow-xs";
              tooltip = t("absent");
            }
          } else if (isLeave) {
            cellStyle = "bg-purple-600 text-white shadow-xs font-bold";
            tooltip = t("on_leave");
            showPalm = true;
          }

          return (
            <div
              key={dayNum}
              className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-semibold relative transition-transform hover:scale-105 ${cellStyle}`}
              title={tooltip}
            >
              <span>{dayNum}</span>
              {showPalm && (
                <span className="mt-0.5 opacity-90">
                  <IconPalm className="w-2.5 h-2.5" />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-3.5 mt-4 text-[11px] text-gray-500 flex-wrap items-center">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> {t("on_time")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> {t("late")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> {t("absent")}
        </span>
        <span className="flex items-center gap-1.5 font-medium text-purple-700">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-600 inline-block" />
          <IconPalm className="w-3 h-3 text-purple-600" />
          {t("on_leave_legend")}
        </span>
      </div>
    </div>
  );
}
