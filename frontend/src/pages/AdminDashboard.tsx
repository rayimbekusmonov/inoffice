import { useEffect, useState } from "react";
import { getDashboardToday, downloadExcel } from "../api/endpoints";

const now = new Date();

/** TT 7-bo'lim: "Admin interfeysi: Tezkor statistika vidjetlari... Excel hisobotni bir bosishda yuklab olish" */
export default function AdminDashboard() {
  const [stats, setStats] = useState<{
    total: number;
    present: number;
    late: number;
    absent: number;
  } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    getDashboardToday().then(setStats).catch(() => {});
  }, []);

  async function handleExcelDownload() {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadExcel(now.getMonth() + 1, now.getFullYear());
    } catch {
      setDownloadError("Yuklab olishda xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Bugungi holat</h1>

      <div className="grid grid-cols-2 gap-3">
        <StatBox label="Jami xodim" value={stats?.total} color="bg-gray-800" />
        <StatBox label="Kelgan" value={stats?.present} color="bg-green-600" />
        <StatBox label="Kechikkan" value={stats?.late} color="bg-amber-500" />
        <StatBox label="Kelmagan" value={stats?.absent} color="bg-red-500" />
      </div>

      <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        <p className="text-sm font-semibold text-gray-700">Hisobot</p>
        {downloadError && (
          <p className="text-red-500 text-xs">{downloadError}</p>
        )}
        <button
          id="excel-download-btn"
          onClick={handleExcelDownload}
          disabled={downloading}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 text-white font-semibold disabled:opacity-60 transition-opacity"
        >
          {downloading ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Yuklanmoqda...
            </>
          ) : (
            <>📊 Excel hisobotni yuklab olish (shu oy)</>
          )}
        </button>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value?: number; color: string }) {
  return (
    <div className={`rounded-2xl p-4 text-white ${color}`}>
      <p className="text-3xl font-bold">{value ?? "—"}</p>
      <p className="text-xs opacity-90 mt-1">{label}</p>
    </div>
  );
}
