import { useEffect, useState } from "react";
import { Branch, createBranch, listBranches } from "../api/endpoints";

/** TT 3.1: "Filiallarni yaratish (nomi, GPS koordinatalari, ruxsat etilgan radius metrda)" */
export default function AdminBranches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [name, setName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setBranches(await listBranches());
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  function useCurrentLocation() {
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocLoading(false);
      },
      () => {
        setError("GPS aniqlab bo'lmadi. Ruxsatni tekshiring.");
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name || !latitude || !longitude) {
      setError("Barcha maydonlarni to'ldiring");
      return;
    }
    setSubmitting(true);
    try {
      await createBranch({
        name,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radiusMeters: parseInt(radius, 10),
      });
      setSuccess(`"${name}" filialy muvaffaqiyatli qo'shildi`);
      setName("");
      setLatitude("");
      setLongitude("");
      setRadius("50");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Filiallar</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        <p className="text-sm font-semibold text-gray-700">Yangi filial qo'shish</p>

        {error && <p className="text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">{error}</p>}
        {success && <p className="text-green-600 text-sm bg-green-50 rounded-xl px-3 py-2">{success}</p>}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Filial nomi"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
        />

        {/* GPS koordinatalari — alohida qatorlarda mobil uchun */}
        <input
          value={latitude}
          onChange={(e) => setLatitude(e.target.value)}
          placeholder="Kenglik (Latitude), masalan: 41.311081"
          type="number"
          step="any"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
        />
        <input
          value={longitude}
          onChange={(e) => setLongitude(e.target.value)}
          placeholder="Uzunlik (Longitude), masalan: 69.240562"
          type="number"
          step="any"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
        />

        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locLoading}
          className="w-full text-sm text-blue-600 font-medium py-2 border border-blue-200 rounded-xl bg-blue-50 disabled:opacity-60 transition-opacity"
        >
          {locLoading ? "GPS aniqlanmoqda..." : "📍 Joriy joylashuvni olish"}
        </button>

        <div className="flex items-center gap-2">
          <input
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            placeholder="Radius (metr)"
            type="number"
            min="10"
            className="flex-1 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
          />
          <span className="text-gray-500 text-sm whitespace-nowrap">metr radius</span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold disabled:opacity-60 transition-opacity"
        >
          {submitting ? "Qo'shilmoqda..." : "Filial qo'shish"}
        </button>
      </form>

      {/* Filiallar ro'yxati */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-gray-500">Mavjud filiallar ({branches.length})</p>
        {branches.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-6">Hali filiallar yo'q</p>
        )}
        {branches.map((b) => (
          <div key={b.id} className="bg-white rounded-xl p-4 border border-gray-100">
            <div className="flex justify-between items-start gap-2">
              <p className="font-medium text-gray-800 text-sm">{b.name}</p>
              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full whitespace-nowrap">
                {b.radiusMeters}m
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {Number(b.latitude).toFixed(6)}, {Number(b.longitude).toFixed(6)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
