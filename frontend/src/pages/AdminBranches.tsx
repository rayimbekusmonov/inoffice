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
  IconAlert,
  IconClock,
  IconLock,
} from "../components/Icons";
import LocationPickerMap from "../components/LocationPickerMap";
import { useLanguage } from "../i18n/LanguageContext";
import { useAdminMode } from "../context/AdminModeContext";

function formatHourMinute(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  try {
    const d = new Date(iso);
    const h = String(d.getUTCHours()).padStart(2, "0");
    const m = String(d.getUTCMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  } catch {
    return fallback;
  }
}

export default function AdminBranches() {
  const { t } = useLanguage();
  const { isSuperAdmin } = useAdminMode();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [name, setName] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [radius, setRadius] = useState("50");
  const [workStartTime, setWorkStartTime] = useState("09:00");
  const [workEndTime, setWorkEndTime] = useState("18:00");
  const [gracePeriod, setGracePeriod] = useState("10");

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
  const [editWorkStart, setEditWorkStart] = useState("09:00");
  const [editWorkEnd, setEditWorkEnd] = useState("18:00");
  const [editGracePeriod, setEditGracePeriod] = useState("10");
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
      setError(t("error_occurred"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name || !latitude || !longitude) {
      setError(t("fill_all_fields"));
      return;
    }
    setSubmitting(true);
    try {
      await createBranch({
        name,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        radiusMeters: parseInt(radius, 10),
        workStartTime: workStartTime ? `${workStartTime}:00` : undefined,
        workEndTime: workEndTime ? `${workEndTime}:00` : undefined,
        gracePeriodMinutes: parseInt(gracePeriod, 10) || 10,
      });
      setSuccess(`"${name}" ${t("branch_added_success")}`);
      setName("");
      setLatitude("");
      setLongitude("");
      setRadius("50");
      setWorkStartTime("09:00");
      setWorkEndTime("18:00");
      setGracePeriod("10");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || t("error_occurred"));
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
    setEditWorkStart(formatHourMinute(b.workStartTime, "09:00"));
    setEditWorkEnd(formatHourMinute(b.workEndTime, "18:00"));
    setEditGracePeriod(String(b.gracePeriodMinutes ?? 10));
    setEditError(null);
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBranch) return;
    setEditError(null);
    if (!editName || !editLat || !editLng) {
      setEditError(t("fill_all_fields"));
      return;
    }
    setSubmitting(true);
    try {
      await updateBranch(editingBranch.id, {
        name: editName,
        latitude: parseFloat(editLat),
        longitude: parseFloat(editLng),
        radiusMeters: parseInt(editRadius, 10),
        workStartTime: editWorkStart ? `${editWorkStart}:00` : undefined,
        workEndTime: editWorkEnd ? `${editWorkEnd}:00` : undefined,
        gracePeriodMinutes: parseInt(editGracePeriod, 10) || 10,
      });
      setEditingBranch(null);
      await load();
    } catch (err: any) {
      setEditError(err?.response?.data?.message || t("edit_error"));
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
      alert(err?.response?.data?.message || t("error_occurred"));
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
        <h1 className="text-xl font-bold text-gray-800">{t("nav_branches")}</h1>
      </div>

      {/* Yangi filial qo'shish formasi */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3 shadow-sm">
        <p className="text-sm font-semibold text-gray-700">{t("add_branch")}</p>

        {error && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
        {success && <p className="text-green-600 text-sm bg-green-50 border border-green-200 rounded-xl px-3 py-2">{success}</p>}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("branch_name_placeholder")}
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
        />

        {/* Interaktiv Xarita & Manzil Qidiruv & Smart Paste */}
        <div className="space-y-1 pt-1">
          <label className="text-xs font-semibold text-gray-700 block">
            {t("set_branch_location")}
          </label>
          <LocationPickerMap
            latitude={latitude ? parseFloat(latitude) : null}
            longitude={longitude ? parseFloat(longitude) : null}
            radiusMeters={parseInt(radius, 10) || 50}
            onChange={(lat, lng) => {
              setLatitude(String(lat));
              setLongitude(String(lng));
            }}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            placeholder={t("radius_placeholder")}
            type="number"
            min="10"
            className="w-32 border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
          />
          <span className="text-gray-500 text-xs">{t("radius_meters_allowed")}</span>
        </div>

        {/* Filial ish vaqti va kechikish chegarasi */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <IconClock className="w-4 h-4 text-indigo-500" />
            <span>{t("branch_work_hours")}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("work_start")}</label>
              <input
                type="time"
                value={workStartTime}
                onChange={(e) => setWorkStartTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("work_end")}</label>
              <input
                type="time"
                value={workEndTime}
                onChange={(e) => setWorkEndTime(e.target.value)}
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("branch_grace_period")}</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="120"
                value={gracePeriod}
                onChange={(e) => setGracePeriod(e.target.value)}
                className="w-24 border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
              />
              <span className="text-xs text-gray-500">{t("minutes")} ({t("grace_period_hint")})</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
        >
          {submitting ? t("adding") : t("add_branch_btn")}
        </button>
      </form>

      {/* Filiallar ro'yxati */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-600">{t("existing_branches")} ({branches.length})</p>
        </div>

        {branches.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-8 bg-white rounded-2xl border border-gray-100">
            {t("no_branches_yet")}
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
                  {b.radiusMeters} {t("meters")}
                </span>
                {b.employeeCount !== undefined && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {b.employeeCount} {t("branch_employees_count")}
                  </p>
                )}
              </div>
            </div>

            {/* Filial ish vaqti va kechikish chegarasi ko'rsatkichi */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
              <IconClock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="font-medium">
                {t("branch_work_hours")}: <b>{formatHourMinute(b.workStartTime, "09:00")} — {formatHourMinute(b.workEndTime, "18:00")}</b>
              </span>
              <span className="text-gray-300">|</span>
              <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                ±{b.gracePeriodMinutes ?? 10} {t("minutes")}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-t border-gray-50">
              <button
                onClick={() => openEdit(b)}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors"
              >
                <IconEdit className="w-3.5 h-3.5" />
                <span>{t("btn_edit")}</span>
              </button>
              {isSuperAdmin ? (
                <button
                  onClick={() => openDelete(b)}
                  className="flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl transition-colors"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span>{t("btn_deactivate")}</span>
                </button>
              ) : (
                <div
                  className="flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-50 px-2.5 py-1.5 rounded-xl border border-gray-100 cursor-not-allowed"
                  title={t("only_super_admin_can_delete_branch")}
                >
                  <IconLock className="w-3.5 h-3.5 text-gray-400" />
                  <span>{t("btn_deactivate")}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Filialni Tahrirlash Modali */}
      {editingBranch && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-base">{t("edit_branch_title")}</h2>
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
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("branch_name_label")}</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Interaktiv Xarita & Manzil Qidiruv & Smart Paste */}
              <div className="space-y-1 pt-1">
                <label className="text-xs font-semibold text-gray-700 block">
                  {t("set_branch_location")}
                </label>
                <LocationPickerMap
                  latitude={editLat ? parseFloat(editLat) : null}
                  longitude={editLng ? parseFloat(editLng) : null}
                  radiusMeters={parseInt(editRadius, 10) || 50}
                  onChange={(lat, lng) => {
                    setEditLat(String(lat));
                    setEditLng(String(lng));
                  }}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("allowed_radius_label")}</label>
                <input
                  value={editRadius}
                  onChange={(e) => setEditRadius(e.target.value)}
                  type="number"
                  min="10"
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {/* Filial ish vaqti va kechikish chegarasi */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <IconClock className="w-4 h-4 text-indigo-500" />
                  <span>{t("branch_work_hours")}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("work_start")}</label>
                    <input
                      type="time"
                      value={editWorkStart}
                      onChange={(e) => setEditWorkStart(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("work_end")}</label>
                    <input
                      type="time"
                      value={editWorkEnd}
                      onChange={(e) => setEditWorkEnd(e.target.value)}
                      className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-gray-500 mb-1 block">{t("branch_grace_period")}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="120"
                      value={editGracePeriod}
                      onChange={(e) => setEditGracePeriod(e.target.value)}
                      className="w-24 border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-blue-500 bg-white"
                    />
                    <span className="text-xs text-gray-500">{t("minutes")} ({t("grace_period_hint")})</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {submitting ? t("saving") : t("save")}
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
              <h2 className="font-bold text-gray-800 text-base">{t("delete_branch_title")}</h2>
              <button
                onClick={() => setDeletingBranch(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-600">
              {t("confirm_delete_branch")} <b className="text-gray-800">"{deletingBranch.name}"</b>
            </p>

            {/* Agar filialda xodimlar bo'lsa */}
            {deletingBranch.employeeCount && deletingBranch.employeeCount > 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-3">
                <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <IconAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t("branch_has_employees_warning")} ({deletingBranch.employeeCount})</span>
                </p>
                <div>
                  <label className="text-xs font-medium text-amber-900 mb-1 block">
                    {t("transfer_employees_question")}
                  </label>
                  <select
                    value={transferTargetId}
                    onChange={(e) => setTransferTargetId(e.target.value)}
                    className="w-full border border-amber-300 rounded-xl p-2.5 text-xs bg-white outline-none focus:border-blue-500"
                  >
                    <option value="">{t("leave_unassigned")}</option>
                    {branches
                      .filter((b) => b.id !== deletingBranch.id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {t("transfer_to_branch")}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500 bg-gray-50 rounded-xl p-3">
                {t("branch_has_no_employees")}
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBranch(null)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors shadow-sm"
              >
                {deleteLoading ? t("deleting") : t("yes_delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
