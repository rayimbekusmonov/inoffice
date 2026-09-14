import { useEffect, useState } from "react";
import {
  Branch,
  createBranch,
  updateBranch,
  deleteBranch,
  listBranches,
} from "../api/endpoints";
import {
  IconBranches,
  IconEdit,
  IconTrash,
  IconMapPin,
  IconClose,
} from "../components/Icons";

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

  // Tahrirlash holati
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [editName, setEditName] = useState("");
  const [editLat, setEditLat] = useState("");
  const [editLng, setEditLng] = useState("");
  const [editRadius, setEditRadius] = useState("50");
  const [editError, setEditError] = useState<string | null>(null);

  // O'chirish holati
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null);
  const [transferTargetId, setTransferTargetId] = useState<string>("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  async function load() {
    try {
      const data = await listBranches();
      setBranches(data);
    } catch {
      setError("Filiallarni yuklab bo'lmadi");
    }
  }

  useEffect(() => {
    load();
  }, []);

  function useCurrentLocation(isEdit = false) {
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        if (isEdit) {
          setEditLat(lat);
          setEditLng(lng);
        } else {
          setLatitude(lat);
          setLongitude(lng);
        }
        setLocLoading(false);
      },
      () => {
        if (isEdit) {
          setEditError("GPS aniqlab bo'lmadi. Ruxsatni tekshiring.");
        } else {
          setError("GPS aniqlab bo'lmadi. Ruxsatni tekshiring.");
        }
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
      setSuccess(`"${name}" filiali muvaffaqiyatli qo'shildi`);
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

  function openEdit(b: Branch) {
    setEditingBranch(b);
    setEditName(b.name);
    setEditLat(String(b.latitude));
    setEditLng(String(b.longitude));
    setEditRadius(String(b.radiusMeters));
    setEditError(null);
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBranch) return;
    setEditError(null);
    if (!editName || !editLat || !editLng) {
      setEditError("Barcha maydonlarni to'ldiring");
      return;
    }
    setSubmitting(true);
    try {
      await updateBranch(editingBranch.id, {
        name: editName,
        latitude: parseFloat(editLat),
        longitude: parseFloat(editLng),
        radiusMeters: parseInt(editRadius, 10),
      });
      setEditingBranch(null);
      await load();
    } catch (err: any) {
      setEditError(err?.response?.data?.message || "Tahrirlashda xatolik");
    } finally {
      setSubmitting(false);
    }
  }

  function openDelete(b: Branch) {
    setDeletingBranch(b);
    // Boshqa birinchi filialni tanlash
    const other = branches.find((item) => item.id !== b.id);
    setTransferTargetId(other ? other.id : "");
  }

  async function handleDeleteConfirm() {
    if (!deletingBranch) return;
    setDeleteLoading(true);
    try {
      await deleteBranch(deletingBranch.id, transferTargetId || undefined);
      setDeletingBranch(null);
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || "O'chirishda xatolik yuz berdi");
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4 pb-24 space-y-5">
      <div className="flex items-center gap-2 mt-2">
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <IconBranches className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-gray-800">Filiallar</h1>
      </div>

      {/* Yangi filial qo'shish formasi */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3 shadow-sm">
        <p className="text-sm font-semibold text-gray-700">Yangi filial qo'shish</p>

        {error && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
        {success && <p className="text-green-600 text-sm bg-green-50 border border-green-200 rounded-xl px-3 py-2">{success}</p>}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Filial nomi (masalan: Chilonzor filiali)"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="Kenglik (Latitude)"
            type="number"
            step="any"
            className="border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
          />
          <input
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="Uzunlik (Longitude)"
            type="number"
            step="any"
            className="border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="button"
          onClick={() => useCurrentLocation(false)}
          disabled={locLoading}
          className="w-full text-xs text-blue-600 font-medium py-2.5 border border-blue-200 rounded-xl bg-blue-50/50 hover:bg-blue-50 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
        >
          <IconMapPin className="w-4 h-4 text-blue-600" />
          <span>{locLoading ? "GPS aniqlanmoqda..." : "Joriy joylashuvni (GPS) olish"}</span>
        </button>

        <div className="flex items-center gap-2">
          <input
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            placeholder="Radius"
            type="number"
            min="10"
            className="w-32 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
          />
          <span className="text-gray-500 text-xs">metr radius ruxsat etilgan</span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
        >
          {submitting ? "Qo'shilmoqda..." : "Filial qo'shish"}
        </button>
      </form>

      {/* Filiallar ro'yxati */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-600">Mavjud filiallar ({branches.length})</p>
        </div>

        {branches.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-8 bg-white rounded-2xl border border-gray-100">
            Hali filiallar mavjud emas
          </p>
        )}

        {branches.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
            <div className="flex justify-between items-start gap-2">
              <div>
                <h3 className="font-bold text-gray-800 text-base">{b.name}</h3>
                <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                  <IconMapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span>{Number(b.latitude).toFixed(6)}, {Number(b.longitude).toFixed(6)}</span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
                  {b.radiusMeters} metr
                </span>
                {b.employeeCount !== undefined && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {b.employeeCount} ta xodim
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-t border-gray-50">
              <button
                onClick={() => openEdit(b)}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <IconEdit className="w-3.5 h-3.5" />
                <span>Tahrirlash</span>
              </button>
              <button
                onClick={() => openDelete(b)}
                className="flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <IconTrash className="w-3.5 h-3.5" />
                <span>O'chirish</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Filialni Tahrirlash Modali */}
      {editingBranch && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-base">Filialni tahrirlash</h2>
              <button
                onClick={() => setEditingBranch(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">{editError}</p>
            )}

            <form onSubmit={handleEditSave} className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Filial nomi</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Kenglik (Lat)</label>
                  <input
                    value={editLat}
                    onChange={(e) => setEditLat(e.target.value)}
                    type="number"
                    step="any"
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Uzunlik (Lng)</label>
                  <input
                    value={editLng}
                    onChange={(e) => setEditLng(e.target.value)}
                    type="number"
                    step="any"
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => useCurrentLocation(true)}
                disabled={locLoading}
                className="w-full text-xs text-blue-600 font-medium py-2.5 border border-blue-200 rounded-xl bg-blue-50/50 hover:bg-blue-50 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
              >
                <IconMapPin className="w-4 h-4 text-blue-600" />
                <span>{locLoading ? "GPS aniqlanmoqda..." : "Joriy joylashuvni (GPS) olish"}</span>
              </button>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Ruxsat radiusi (metr)</label>
                <input
                  value={editRadius}
                  onChange={(e) => setEditRadius(e.target.value)}
                  type="number"
                  min="10"
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {submitting ? "Saqlanmoqda..." : "Saqlash"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filialni O'chirish Tasdiqlash Modali */}
      {deletingBranch && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-base">Filialni o'chirish</h2>
              <button
                onClick={() => setDeletingBranch(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-600">
              Haqiqatan ham <b className="text-gray-800">"{deletingBranch.name}"</b> filialini o'chirmoqchimisiz?
            </p>

            {/* Agar filialda xodimlar bo'lsa */}
            {deletingBranch.employeeCount && deletingBranch.employeeCount > 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-3">
                <p className="text-xs font-semibold text-amber-800">
                  ⚠️ Diqqat: Ushbu filialda {deletingBranch.employeeCount} nafar xodim biriktirilgan!
                </p>
                <div>
                  <label className="text-xs font-medium text-amber-900 mb-1 block">
                    Xodimlarni qayerga o'tkazmoqchisiz?
                  </label>
                  <select
                    value={transferTargetId}
                    onChange={(e) => setTransferTargetId(e.target.value)}
                    className="w-full border border-amber-300 rounded-xl p-2.5 text-xs bg-white outline-none focus:border-blue-500"
                  >
                    <option value="">— Biriktirmasdan qoldirish (Filialsiz) —</option>
                    {branches
                      .filter((b) => b.id !== deletingBranch.id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} filialiga ko'chirish
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500 bg-gray-50 rounded-xl p-3">
                Ushbu filialda hozirda xodimlar mavjud emas.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBranch(null)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors shadow-sm"
              >
                {deleteLoading ? "O'chirilmoqda..." : "Ha, o'chirilsin"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
