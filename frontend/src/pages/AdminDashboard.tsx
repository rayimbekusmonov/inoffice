import { useEffect, useState } from "react";
import { getDashboardToday, getExportExcelUrl } from "../api/endpoints";

const now = new Date();

/** TT 7-bo'lim: "Admin interfeysi: Tezkor statistika vidjetlari... Excel hisobotni bir bosishda yuklab olish" */
export default function AdminDashboard() {
  const [stats, setStats] = useState<{
    total: number;
    present: number;
    late: number;
    absent: number;
  } | null>(null);

  useEffect(() => {
    getDashboardToday().then(setStats).catch(() => {});
  }, []);

  const exportUrl = getExportExcelUrl(now.getMonth() + 1, now.getFullYear());

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Admin panel — Bugungi holat</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatBox label="Jami xodim" value={stats?.total} color="bg-gray-800" />
        <StatBox label="Kelgan" value={stats?.present} color="bg-ontime" />
        <StatBox label="Kechikkan" value={stats?.late} color="bg-late" />
        <StatBox label="Kelmagan" value={stats?.absent} color="bg-absent" />
      </div>

      <a
        href={exportUrl}
        className="inline-block px-5 py-3 rounded-xl bg-brand-600 text-white font-semibold"
      >
        📊 Excel hisobotni yuklab olish (shu oy)
      </a>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value?: number; color: string }) {
  return (
    <div className={`rounded-2xl p-4 text-white ${color}`}>
      <p className="text-2xl font-bold">{value ?? "—"}</p>
      <p className="text-xs opacity-90">{label}</p>
    </div>
  );
}
