interface Props {
  isCheckedIn: boolean;
  isCheckedOut: boolean;
  status?: string | null;
  onCheckIn: () => void;
  onCheckOut: () => void;
  loading?: boolean;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  ON_TIME: { label: "O'z vaqtida", color: "text-ontime" },
  LATE: { label: "Kechikkan", color: "text-late" },
  EARLY_LEAVE: { label: "Erta ketgan", color: "text-late" },
  ABSENT: { label: "Kelmagan", color: "text-absent" },
  ON_LEAVE: { label: "Ruxsatda", color: "text-brand-600" },
};

/** TT 7-bo'lim: "Bosh sahifada yirik holat kartochkasi (Keldim / Ketdim tugmasi)" */
export default function StatusCard({
  isCheckedIn,
  isCheckedOut,
  status,
  onCheckIn,
  onCheckOut,
  loading,
}: Props) {
  const statusInfo = status ? STATUS_LABELS[status] : null;

  return (
    <div className="rounded-3xl bg-white shadow-sm border border-gray-100 p-6 text-center">
      <p className="text-sm text-gray-500 mb-1">Bugungi holat</p>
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
          {loading ? "Yuborilmoqda..." : "✅ Keldim"}
        </button>
      )}

      {isCheckedIn && !isCheckedOut && (
        <button
          onClick={onCheckOut}
          disabled={loading}
          className="w-full py-5 rounded-2xl bg-absent text-white text-xl font-bold shadow-md active:scale-95 transition disabled:opacity-50"
        >
          {loading ? "Yuborilmoqda..." : "🚪 Ketdim"}
        </button>
      )}

      {isCheckedIn && isCheckedOut && (
        <div className="py-5 rounded-2xl bg-gray-100 text-gray-600 font-medium">
          Bugungi ish kuni yakunlandi ✔️
        </div>
      )}
    </div>
  );
}
