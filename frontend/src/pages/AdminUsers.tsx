import { useEffect, useState } from "react";
import {
  AdminUser,
  Branch,
  createUser,
  deactivateUser,
  listBranches,
  listUsers,
  updateUser,
} from "../api/endpoints";
import { useLanguage } from "../i18n/LanguageContext";

export default function AdminUsers() {
  const { t } = useLanguage();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Yangi xodim qo'shish form state
  const [addForm, setAddForm] = useState({
    telegramId: "",
    fullName: "",
    branchId: "",
    role: "EMPLOYEE" as "ADMIN" | "EMPLOYEE",
  });

  // Tahrirlash modal state
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    nickname: "",
    branchId: "",
    role: "EMPLOYEE" as "ADMIN" | "EMPLOYEE",
    isActive: true,
  });

  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [filterActive, setFilterActive] = useState<"all" | "active" | "inactive">("active");

  async function load() {
    const [u, b] = await Promise.all([listUsers(), listBranches()]);
    setUsers(u);
    setBranches(b);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  // --- Qo'shish ---
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(null);
    if (!addForm.telegramId || !addForm.fullName) {
      setAddError(t("telegram_and_fullname_required"));
      return;
    }
    setSubmitting(true);
    try {
      await createUser({
        telegramId: addForm.telegramId,
        fullName: addForm.fullName,
        role: addForm.role,
        branchId: addForm.branchId || undefined,
      });
      setAddSuccess(`${addForm.fullName} ${t("user_added_success")}`);
      setAddForm({ telegramId: "", fullName: "", branchId: "", role: "EMPLOYEE" });
      await load();
    } catch (err: any) {
      setAddError(err?.response?.data?.message || t("error_occurred"));
    } finally {
      setSubmitting(false);
    }
  }

  // --- Tahrirlash modal ochish ---
  function openEdit(user: AdminUser) {
    setEditingUser(user);
    setEditForm({
      fullName: user.fullName,
      nickname: user.nickname || "",
      branchId: user.branch?.id ?? "",
      role: user.role,
      isActive: user.isActive,
    });
    setEditError(null);
  }

  // --- Tahrirlashni saqlash ---
  async function handleEditSave() {
    if (!editingUser) return;
    setEditError(null);
    if (!editForm.fullName.trim()) {
      setEditError(t("fullname_not_empty"));
      return;
    }
    setSubmitting(true);
    try {
      await updateUser(editingUser.id, {
        fullName: editForm.fullName,
        nickname: editForm.nickname.trim() || undefined,
        branchId: editForm.branchId || null,
        role: editForm.role,
        isActive: editForm.isActive,
      });
      setEditingUser(null);
      await load();
    } catch (err: any) {
      setEditError(err?.response?.data?.message || t("edit_error"));
    } finally {
      setSubmitting(false);
    }
  }

  // --- Deaktivatsiya ---
  async function handleDeactivate(user: AdminUser) {
    if (!window.confirm(`${user.fullName} ${t("deactivate_confirm")}`)) return;
    try {
      await deactivateUser(user.id);
      await load();
    } catch {
      alert(t("error_occurred"));
    }
  }

  // --- Aktivlashtirish (isActive: true) ---
  async function handleActivate(user: AdminUser) {
    try {
      await updateUser(user.id, { isActive: true });
      await load();
    } catch {
      alert(t("error_occurred"));
    }
  }

  // Filtr
  const filteredUsers = users.filter((u) => {
    if (filterActive === "active") return u.isActive;
    if (filterActive === "inactive") return !u.isActive;
    return true;
  });

  const roleLabel = (role: string) => (role === "ADMIN" ? t("administrator") : t("employee"));

  return (
    <div className="max-w-lg mx-auto p-4 space-y-5">
      <h1 className="text-xl font-bold text-gray-800 mt-2">{t("nav_users")}</h1>

      {/* Yangi xodim qo'shish */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3 shadow-sm"
      >
        <p className="text-sm font-semibold text-gray-700">{t("add_user")}</p>

        {addError && (
          <p className="text-red-600 text-sm bg-red-50 rounded-xl px-3 py-2">{addError}</p>
        )}
        {addSuccess && (
          <p className="text-green-600 text-sm bg-green-50 rounded-xl px-3 py-2">{addSuccess}</p>
        )}

        <input
          value={addForm.telegramId}
          onChange={(e) => setAddForm((f) => ({ ...f, telegramId: e.target.value }))}
          placeholder={t("telegram_id_placeholder")}
          type="number"
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
        />
        <input
          value={addForm.fullName}
          onChange={(e) => setAddForm((f) => ({ ...f, fullName: e.target.value }))}
          placeholder={t("full_name_input_placeholder")}
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
        />
        <select
          value={addForm.branchId}
          onChange={(e) => setAddForm((f) => ({ ...f, branchId: e.target.value }))}
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400 bg-white"
        >
          <option value="">{t("select_branch_option")}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select
          value={addForm.role}
          onChange={(e) => setAddForm((f) => ({ ...f, role: e.target.value as any }))}
          className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400 bg-white"
        >
          <option value="EMPLOYEE">{t("employee")}</option>
          <option value="ADMIN">{t("administrator")}</option>
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm disabled:opacity-60 transition-opacity"
        >
          {submitting ? t("adding") : t("add_user_btn")}
        </button>
      </form>

      {/* Ro'yxat va filtr */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-500">
            {t("users_count")} ({filteredUsers.length})
          </p>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1 text-xs">
            {(["active", "inactive", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterActive(f)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  filterActive === f
                    ? "bg-white shadow-sm text-gray-800 font-semibold"
                    : "text-gray-500"
                }`}
              >
                {f === "active" ? t("active_users") : f === "inactive" ? t("inactive_users") : t("all_users")}
              </button>
            ))}
          </div>
        </div>

        {filteredUsers.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-6">{t("no_users_found")}</p>
        )}

        {filteredUsers.map((u) => (
          <div
            key={u.id}
            className={`bg-white rounded-xl p-4 border transition-all ${
              u.isActive ? "border-gray-100" : "border-gray-200 opacity-60"
            }`}
          >
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-3 min-w-0">
                {u.avatarUrl ? (
                  <img
                    src={u.avatarUrl}
                    alt={u.fullName}
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-gray-200"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {u.fullName.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 truncate">
                    <p className="font-semibold text-gray-800 text-sm truncate">{u.fullName}</p>
                    {u.nickname && (
                      <span className="text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 shrink-0">
                        @{u.nickname}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {u.branch?.name ?? t("no_branch_assigned")}
                  </p>
                  <p className="text-xs text-gray-300 mt-0.5">ID: {u.telegramId}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    u.role === "ADMIN"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {roleLabel(u.role)}
                </span>
                {!u.isActive && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600">
                    {t("inactive_users")}
                  </span>
                )}
              </div>
            </div>

            {/* Tugmalar */}
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => openEdit(u)}
                className="flex-1 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
              >
                ✏️ {t("btn_edit")}
              </button>
              {u.isActive ? (
                <button
                  onClick={() => handleDeactivate(u)}
                  className="flex-1 py-2 rounded-lg border border-red-100 text-red-500 text-xs font-medium hover:bg-red-50 transition-colors"
                >
                  🚫 {t("btn_deactivate")}
                </button>
              ) : (
                <button
                  onClick={() => handleActivate(u)}
                  className="flex-1 py-2 rounded-lg border border-green-100 text-green-600 text-xs font-medium hover:bg-green-50 transition-colors"
                >
                  ✅ {t("btn_activate")}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tahrirlash modali */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="font-bold text-gray-800 text-base">{t("edit_user_title")}</h2>
              <button
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                ✕
              </button>
            </div>

            {editError && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl px-3 py-2">{editError}</p>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("full_name_label")}</label>
                <input
                  value={editForm.fullName}
                  onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("nickname_label")} (@)</label>
                <input
                  value={editForm.nickname}
                  onChange={(e) => setEditForm((f) => ({ ...f, nickname: e.target.value }))}
                  placeholder="username"
                  maxLength={50}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("nav_branches")}</label>
                <select
                  value={editForm.branchId}
                  onChange={(e) => setEditForm((f) => ({ ...f, branchId: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                >
                  <option value="">{t("no_branch_assigned_option")}</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{t("position_label")}</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as any }))}
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                >
                  <option value="EMPLOYEE">{t("employee")}</option>
                  <option value="ADMIN">{t("administrator")}</option>
                </select>
              </div>

              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
                <span className="text-sm font-medium text-gray-700">{t("active_can_login")}</span>
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handleEditSave}
                disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
              >
                {submitting ? t("saving") : t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
