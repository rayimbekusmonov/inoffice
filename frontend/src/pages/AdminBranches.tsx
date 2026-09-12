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

  async function load() {
    setBranches(await listBranches());
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  function useCurrentLocation() {
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name || !latitude || !longitude) {
      setError("Barcha maydonlarni to'ldiring");
      return;
    }
    try {
      await createBranch({
        name,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radiusMeters: parseInt(radius, 10),
      });
      setName("");
      setLatitude("");
      setLongitude("");
      setRadius("50");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Xatolik yuz berdi");
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Filiallar</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Filial nomi"
          className="w-full border border-gray-200 rounded-xl p-3"
        />
        <div className="flex gap-2">
          <input
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="Latitude"
            className="flex-1 border border-gray-200 rounded-xl p-3"
          />
          <input
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="Longitude"
            className="flex-1 border border-gray-200 rounded-xl p-3"
          />
        </div>
        <button
          type="button"
          onClick={useCurrentLocation}
          className="text-sm text-brand-600 font-medium"
        >
          📍 Joriy joylashuvni olish
        </button>
        <input
          value={radius}
          onChange={(e) => setRadius(e.target.value)}
          placeholder="Radius (metr)"
          className="w-full border border-gray-200 rounded-xl p-3"
        />
        <button className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold">
          Filial qo'shish
        </button>
      </form>

      <div className="space-y-2">
        {branches.map((b) => (
          <div key={b.id} className="bg-white rounded-xl p-3 border border-gray-100 flex justify-between text-sm">
            <span className="font-medium">{b.name}</span>
            <span className="text-gray-500">Radius: {b.radiusMeters}m</span>
          </div>
        ))}
      </div>
    </div>
  );
}
