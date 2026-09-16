import { useEffect, useState } from "react";
import {
  AdminUser,
  Branch,
  createUser,
  deactivateUser,
  deleteUserPermanently,
  listBranches,
  listUsers,
  updateUser,
  UserRole,
} from "../api/endpoints";
import { useLanguage } from "../i18n/LanguageContext";
import { useAdminMode } from "../context/AdminModeContext";
import { openTelegramLink } from "../telegram";
import {
  IconInfo,
  IconLink,
  IconEdit,
  IconUserX,
  IconCheck,
  IconClose,
  IconCopy,
  IconSend,
  IconHourglass,
  IconTrash,
  IconLock,
  IconCrown,
} from "../components/Icons";

export default function AdminUsers() {
  const { t } = useLanguage();
  const { currentUser, isSuperAdmin } = useAdminMode();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Yangi xodim qo'shish form state
  const [addForm, setAddForm] = useState({
    telegramId: "",
    telegramUsername: "",
    fullName: "",
    branchId: "",
    role: "EMPLOYEE" as UserRole,
  });

  // Taklif havolasi modali
  const [inviteModalUser, setInviteModalUser] = useState<{
    fullName: string;
    inviteToken: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Tahrirlash modal state
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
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

  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    nickname: "",
    branchId: "",
    role: "EMPLOYEE" as UserRole,
    isActive: true,
    workStartTime: "09:00",
    workEndTime: "18:00",
  });

  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [filterActive, setFilterActive] = useState<"all" | "active" | "inactive">("active");
  const [filterRole, setFilterRole] = useState<"all" | "EMPLOYEE" | "ADMIN" | "SUPER_ADMIN">("all");

  async function load() {
    const [u, b] = await Promise.all([listUsers(), listBranches()]);
    setUsers(u);
    setBranches(b);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  // Ruxsatlar mantiqi
  const isSelf = (targetId: string) => currentUser?.id === targetId;

  const canEditUser = (u: AdminUser) => {
    if (isSuperAdmin) return true;
    if (isSelf(u.id)) return true;
    return u.role === "EMPLOYEE";
  };

  const canDeactivateUser = (u: AdminUser) => {
    if (isSelf(u.id)) return false;
    if (u.role === "SUPER_ADMIN") return false;
    if (isSuperAdmin) return true;
    return u.role === "EMPLOYEE";
  };

  const canDeleteUser = (u: AdminUser) => {
    if (isSelf(u.id)) return false;
    if (u.role === "SUPER_ADMIN") return false;
    if (isSuperAdmin) return true;
    return u.role === "EMPLOYEE";
  };

  // --- Qo'shish ---
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(null);
    if (!addForm.fullName.trim()) {
      setAddError(t("fullname_not_empty"));
      return;
    }
    if (addForm.role === "ADMIN" && !isSuperAdmin) {
      setAddError(t("only_super_admin_can_assign_admin"));
      return;
    }
    setSubmitting(true);
    try {
      const res = await createUser({
        telegramId: addForm.telegramId.trim() || undefined,
        telegramUsername: addForm.telegramUsername.trim() || undefined,
        fullName: addForm.fullName.trim(),
        role: addForm.role,
        branchId: addForm.branchId || undefined,
      });
      setAddSuccess(`${addForm.fullName} ${t("user_added_success")}`);
      setAddForm({
        telegramId: "",
        telegramUsername: "",
        fullName: "",
        branchId: "",
        role: "EMPLOYEE",
      });
      if (res.inviteToken) {
        setInviteModalUser({ fullName: res.fullName, inviteToken: res.inviteToken });
      }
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
      workStartTime: formatHourMinute(user.workStartTime, "09:00"),
      workEndTime: formatHourMinute(user.workEndTime, "18:00"),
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
        // SUPER_ADMIN roli o'zgartirilmaydi
        role: editingUser.role === "SUPER_ADMIN" ? undefined : editForm.role,
        isActive: editForm.isActive,
        workStartTime: editForm.workStartTime ? `${editForm.workStartTime}:00` : undefined,
        workEndTime: editForm.workEndTime ? `${editForm.workEndTime}:00` : undefined,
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
    } catch (err: any) {
      alert(err?.response?.data?.message || t("error_occurred"));
    }
  }

  // --- Aktivlashtirish (isActive: true) ---
  async function handleActivate(user: AdminUser) {
    try {
      await updateUser(user.id, { isActive: true });
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || t("error_occurred"));
    }
  }

  // --- Butunlay o'chirish (Permanent Delete) ---
  async function handlePermanentDelete() {
    if (!deletingUser) return;
    setSubmitting(true);
    try {
      await deleteUserPermanently(deletingUser.id);
      setDeletingUser(null);
      if (editingUser?.id === deletingUser.id) {
        setEditingUser(null);
      }
      await load();
    } catch (err: any) {
      alert(err?.response?.data?.message || t("error_occurred"));
    } finally {
      setSubmitting(false);
    }
  }

  // Filtr
  const filteredUsers = users.filter((u) => {
    if (filterActive === "active" && !u.isActive) return false;
    if (filterActive === "inactive" && u.isActive) return false;
    if (filterRole !== "all" && u.role !== filterRole) return false;
    return true;
  });

  const roleLabel = (role: string) => {
    if (role === "SUPER_ADMIN") return t("super_admin");
    if (role === "ADMIN") return t("administrator");
    return t("employee");
  };

  return (
    <div className="max-w-lg mx-auto p-4 space-y-5 pb-24">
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

        <div>
          <label className="text-xs font-semibold text-gray-700 mb-1 block">
            {t("full_name_label")} *
          </label>
          <input
            value={addForm.fullName}
            onChange={(e) => setAddForm((f) => ({ ...f, fullName: e.target.value }))}
            placeholder={t("full_name_input_placeholder")}
            className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
            required
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-700 mb-1 flex items-center justify-between">
            <span>{t("telegram_username_label")}</span>
            <span className="text-[11px] text-gray-400 font-normal">{t("optional_badge")}</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-gray-400 font-semibold text-sm">@</span>
            <input
              value={addForm.telegramUsername}
              onChange={(e) => setAddForm((f) => ({ ...f, telegramUsername: e.target.value }))}
              placeholder={t("telegram_username_placeholder")}
              className="w-full pl-8 pr-3 border border-gray-200 rounded-xl py-3 text-sm outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-700 mb-1 flex items-center justify-between">
            <span>{t("telegram_id_label")}</span>
            <span className="text-[11px] text-gray-400 font-normal">{t("optional_badge")}</span>
          </label>
          <input
            value={addForm.telegramId}
            onChange={(e) => setAddForm((f) => ({ ...f, telegramId: e.target.value }))}
            placeholder={t("telegram_id_placeholder")}
            type="number"
            className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400"
          />
          <p className="text-[11px] text-gray-500 mt-1.5 flex items-start gap-1.5 leading-normal bg-blue-50/60 border border-blue-100/80 rounded-xl p-2">
            <IconInfo className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            <span>{t("optional_id_helper")}</span>
          </p>
        </div>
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
        <div className="space-y-1">
          <select
            value={addForm.role}
            onChange={(e) => setAddForm((f) => ({ ...f, role: e.target.value as UserRole }))}
            className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-400 bg-white"
          >
            <option value="EMPLOYEE">{t("employee")}</option>
            {isSuperAdmin && (
              <option value="ADMIN">{t("administrator")}</option>
            )}
          </select>
          {!isSuperAdmin && (
            <p className="text-[11px] text-gray-400 flex items-center gap-1.5 bg-gray-50 p-2 rounded-xl border border-gray-100">
              <IconInfo className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>{t("only_super_admin_can_assign_admin")}</span>
            </p>
          )}
        </div>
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-sm font-semibold text-gray-500">
            {t("users_count")} ({filteredUsers.length})
          </p>
          <div className="flex flex-wrap gap-1.5 items-center">
            {/* Faollik filtri */}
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

            {/* Rol filtri */}
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="bg-gray-100 border-none rounded-lg px-2 py-1.5 text-xs text-gray-700 outline-none font-medium"
            >
              <option value="all">{t("all_users")}</option>
              <option value="EMPLOYEE">{t("employee")}</option>
              <option value="ADMIN">{t("administrator")}</option>
              <option value="SUPER_ADMIN">👑 {t("super_admin")}</option>
            </select>
          </div>
        </div>

        {filteredUsers.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-6">{t("no_users_found")}</p>
        )}

        {filteredUsers.map((u) => {
          const userCanEdit = canEditUser(u);
          const userCanDeactivate = canDeactivateUser(u);
          const userCanDelete = canDeleteUser(u);

          return (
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
                    <div
                      className={`w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0 ${
                        u.role === "SUPER_ADMIN"
                          ? "bg-gradient-to-tr from-amber-500 to-yellow-500 shadow-sm"
                          : "bg-gradient-to-tr from-indigo-500 to-purple-600"
                      }`}
                    >
                      {u.fullName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate">
                      <p className="font-semibold text-gray-800 text-sm truncate">{u.fullName}</p>
                      {u.nickname && u.nickname.toLowerCase() !== "user" && (
                        <span className="text-[10px] font-medium text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 shrink-0">
                          @{u.nickname.replace(/^@+/, "")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {u.branch?.name ?? t("no_branch_assigned")}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      {u.telegramId ? (
                        <span className="text-[11px] text-gray-400">ID: {u.telegramId}</span>
                      ) : (
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <IconHourglass className="w-3 h-3 text-amber-600 animate-pulse" />
                          <span>{t("pending_activation")}</span>
                        </span>
                      )}
                      {u.telegramUsername && u.telegramUsername.toLowerCase() !== "user" && (
                        <span className="text-[11px] text-blue-600 font-medium">
                          @{u.telegramUsername.replace(/^@+/, "")}
                        </span>
                      )}
                    </div>
                    {u.inviteToken && !u.telegramId && (
                      <button
                        type="button"
                        onClick={() => setInviteModalUser({ fullName: u.fullName, inviteToken: u.inviteToken! })}
                        className="text-[11px] text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1.5 mt-1.5"
                      >
                        <IconLink className="w-3 h-3" />
                        <span>{t("invite_link_btn")}</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${
                      u.role === "SUPER_ADMIN"
                        ? "bg-amber-100 text-amber-900 border border-amber-300 font-semibold shadow-xs"
                        : u.role === "ADMIN"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {u.role === "SUPER_ADMIN" && <IconCrown className="w-3 h-3 text-amber-600" />}
                    <span>{roleLabel(u.role)}</span>
                  </span>
                  {!u.isActive && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600">
                      {t("inactive_users")}
                    </span>
                  )}
                </div>
              </div>

              {/* Tugmalar */}
              <div className="flex items-center gap-2 mt-3">
                {userCanEdit ? (
                  <button
                    onClick={() => openEdit(u)}
                    className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <IconEdit className="w-3.5 h-3.5 text-gray-500" />
                    <span>{t("btn_edit")}</span>
                  </button>
                ) : (
                  <div
                    className="flex-1 py-2 rounded-xl border border-gray-100 text-gray-400 text-xs font-medium flex items-center justify-center gap-1.5 bg-gray-50 cursor-not-allowed"
                    title={u.role === "SUPER_ADMIN" ? t("cannot_modify_super_admin") : t("only_super_admin_can_assign_admin")}
                  >
                    <IconLock className="w-3.5 h-3.5 text-gray-400" />
                    <span>{t("btn_edit")}</span>
                  </div>
                )}

                {userCanDeactivate ? (
                  u.isActive ? (
                    <button
                      onClick={() => handleDeactivate(u)}
                      className="flex-1 py-2 rounded-xl border border-amber-200 text-amber-700 text-xs font-semibold hover:bg-amber-50 transition-colors flex items-center justify-center gap-1.5"
                      title={t("btn_deactivate")}
                    >
                      <IconUserX className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t("btn_deactivate")}</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleActivate(u)}
                      className="flex-1 py-2 rounded-xl border border-green-200 text-green-700 text-xs font-semibold hover:bg-green-50 transition-colors flex items-center justify-center gap-1.5"
                      title={t("btn_activate")}
                    >
                      <IconCheck className="w-3.5 h-3.5 text-green-600" />
                      <span>{t("btn_activate")}</span>
                    </button>
                  )
                ) : u.role === "SUPER_ADMIN" ? (
                  <div
                    className="flex-1 py-2 rounded-xl border border-amber-100 text-amber-600/70 text-[11px] font-medium flex items-center justify-center gap-1 bg-amber-50/50 cursor-not-allowed"
                    title={t("cannot_modify_super_admin")}
                  >
                    <IconCrown className="w-3 h-3 text-amber-500" />
                    <span>{t("super_admin")}</span>
                  </div>
                ) : isSelf(u.id) ? null : (
                  <div
                    className="flex-1 py-2 rounded-xl border border-gray-100 text-gray-400 text-xs font-medium flex items-center justify-center gap-1 bg-gray-50 cursor-not-allowed"
                    title={t("only_super_admin_can_assign_admin")}
                  >
                    <IconLock className="w-3.5 h-3.5 text-gray-400" />
                    <span>{u.isActive ? t("btn_deactivate") : t("btn_activate")}</span>
                  </div>
                )}

                {userCanDelete && (
                  <button
                    type="button"
                    onClick={() => setDeletingUser(u)}
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 active:scale-95 transition-all flex items-center justify-center shrink-0"
                    title={t("btn_delete_permanently")}
                  >
                    <IconTrash className="w-4 h-4 text-red-500" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tahrirlash modali */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[88vh] overflow-y-auto animate-slide-up shadow-2xl safe-area-bottom pb-8 sm:pb-5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-gray-800 text-base">{t("edit_user_title")}</h2>
                {editingUser.role === "SUPER_ADMIN" && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-semibold inline-flex items-center gap-1">
                    <IconCrown className="w-3 h-3 text-amber-600" />
                    <span>{t("super_admin")}</span>
                  </span>
                )}
              </div>
              <button
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center text-sm font-bold transition-colors"
              >
                <IconClose className="w-4 h-4" />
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
                {editingUser.role === "SUPER_ADMIN" ? (
                  <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm font-semibold">
                    <IconCrown className="w-4 h-4 text-amber-600" />
                    <span>{t("super_admin")} ({t("cannot_modify_super_admin")})</span>
                  </div>
                ) : (
                  <>
                    <select
                      value={editForm.role}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as UserRole }))}
                      className={`w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white ${
                        !isSuperAdmin ? "opacity-60 cursor-not-allowed bg-gray-50" : ""
                      }`}
                    >
                      <option value="EMPLOYEE">{t("employee")}</option>
                      <option value="ADMIN">{t("administrator")}</option>
                    </select>
                    {!isSuperAdmin && (
                      <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                        <IconLock className="w-3 h-3 text-gray-400" />
                        <span>{t("only_super_admin_can_assign_admin")}</span>
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">{t("work_start")}</label>
                  <input
                    type="time"
                    value={editForm.workStartTime}
                    onChange={(e) => setEditForm((f) => ({ ...f, workStartTime: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">{t("work_end")}</label>
                  <input
                    type="time"
                    value={editForm.workEndTime}
                    onChange={(e) => setEditForm((f) => ({ ...f, workEndTime: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={editForm.isActive}
                  disabled={editingUser.role === "SUPER_ADMIN"}
                  onChange={(e) => setEditForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-blue-600 rounded disabled:opacity-50"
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

            {canDeleteUser(editingUser) && (
              <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    const toDel = editingUser;
                    setEditingUser(null);
                    setDeletingUser(toDel);
                  }}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center gap-1.5 py-1.5 px-2 rounded-lg hover:bg-red-50 transition-colors"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  <span>{t("delete_permanently")}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Taklif havolasi modali */}
      {inviteModalUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[110] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-slide-up safe-area-bottom pb-8 sm:pb-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                  <IconLink className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-gray-800 text-base">{t("invite_link_title")}</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInviteModalUser(null);
                  setCopiedLink(false);
                }}
                className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-bold text-gray-800">{inviteModalUser.fullName}</p>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {t("invite_link_desc")}
                </p>
              </div>

              {(() => {
                const tgWebApp = (window as any).Telegram?.WebApp;
                const botUser = (tgWebApp?.initDataUnsafe?.bot?.username || "in_office_bot").replace(/^@/, "");
                const link = `https://t.me/${botUser}?start=${inviteModalUser.inviteToken}`;

                return (
                  <div className="space-y-3 pt-1">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 select-all break-all text-xs font-mono text-slate-800 font-medium">
                      {link}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(link);
                          setCopiedLink(true);
                          setTimeout(() => setCopiedLink(false), 2500);
                        }}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                          copiedLink
                            ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                            : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/20 active:scale-95"
                        }`}
                      >
                        {copiedLink ? <IconCheck className="w-3.5 h-3.5" /> : <IconCopy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? t("link_copied") : t("copy_link")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(
                            `${inviteModalUser.fullName} uchun InOffice tizimiga kirish havolasi: @${botUser}`
                          )}`;
                          openTelegramLink(shareUrl);
                        }}
                        className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center gap-2 transition-all active:scale-95 border border-gray-200"
                      >
                        <IconSend className="w-3.5 h-3.5 text-blue-500" />
                        <span>{t("open_telegram_share")}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Butunlay o'chirish tasdiqlash modali */}
      {deletingUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[120] flex items-end justify-center sm:items-center sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl animate-slide-up safe-area-bottom pb-8 sm:pb-6">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 border border-red-200 flex items-center justify-center mx-auto shadow-inner">
              <IconTrash className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">{t("delete_user_confirm_title")}</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                <b className="text-gray-900 font-semibold">{deletingUser.fullName}</b> {t("delete_user_confirm_desc")}
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handlePermanentDelete}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm disabled:opacity-60 flex items-center justify-center gap-1.5 active:scale-95"
              >
                <IconTrash className="w-3.5 h-3.5" />
                <span>{submitting ? t("deleting") : t("delete_permanently")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
