import { useEffect, useState } from "react";
import { getDashboardToday, downloadExcel } from "../api/endpoints";

const now = new Date();
const MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun",
  "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr",
];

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

  // Excel sozlamalari
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [fileName, setFileName] = useState(
    `davomat_${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, "0")}`
  );

  // Oy yoki yil o'zgarsa fayl nomini yangilash
  function handleMonthChange(month: number) {
    setSelectedMonth(month);
    setFileName(`davomat_${selectedYear}_${String(month).padStart(2, "0")}`);
  }
  function handleYearChange(year: number) {
    setSelectedYear(year);
    setFileName(`davomat_${year}_${String(selectedMonth).padStart(2, "0")}`);
  }

  useEffect(() => {
    getDashboardToday().then(setStats).catch(() => {});
  }, []);

  async function handleExcelDownload() {
    setDownloading(true);
    setDownloadError(null);
    try {
      const customName = fileName.trim() || `davomat_${selectedYear}_${selectedMonth}`;
      await downloadExcel(selectedMonth, selectedYear, customName);
    } catch {
      setDownloadError("Yuklab olishda xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setDownloading(false);
    }
  }

  const years = [now.getFullYear() - 1, now.getFullYear()];

  return (
    <div className="max-w-lg mx-auto p-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Bugungi holat</h1>

      <div className="grid grid-cols-2 gap-3">
        <StatBox label="Jami xodim" value={stats?.total} color="bg-gray-800" />
        <StatBox label="Kelgan" value={stats?.present} color="bg-green-600" />
        <StatBox label="Kechikkan" value={stats?.late} color="bg-amber-500" />
        <StatBox label="Kelmagan" value={stats?.absent} color="bg-red-500" />
      </div>

      {/* Excel hisoboti */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        <p className="text-sm font-semibold text-gray-700">📊 Excel hisoboti</p>

        {/* Oy va yil tanlash */}
        <div className="flex gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => handleMonthChange(Number(e.target.value))}
            className="flex-1 border border-gray-200 rounded-xl p-2.5 text-sm bg-white outline-none focus:border-blue-400"
          >
            {MONTHS.map((m, i) => (
              <option key={i + 1} value={i + 1}>{m}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => handleYearChange(Number(e.target.value))}
            className="w-24 border border-gray-200 rounded-xl p-2.5 text-sm bg-white outline-none focus:border-blue-400"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        {/* Fayl nomi */}
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Fayl nomi (.xlsx qo'shiladi)</label>
          <input
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="Fayl nomi"
            className="w-full border border-gray-200 rounded-xl p-2.5 text-sm outline-none focus:border-blue-400"
          />
        </div>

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
            <>⬇️ Yuklab olish — {MONTHS[selectedMonth - 1]} {selectedYear}</>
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
