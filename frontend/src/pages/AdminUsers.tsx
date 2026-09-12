import { useEffect, useState } from "react";
import { AdminUser, Branch, createUser, listBranches, listUsers } from "../api/endpoints";

/** TT 3.1: "Xodimlarni tizimga qo'shish" + 6-bo'lim POST /api/v1/admin/users */
export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [telegramId, setTelegramId] = useState("");
  const [fullName, setFullName] = useState("");
  const [branchId, setBranchId] = useState("");
  const [role, setRole] = useState<"ADMIN" | "EMPLOYEE">("EMPLOYEE");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function load() {
    const [u, b] = await Promise.all([listUsers(), listBranches()]);
    setUsers(u);
    setBranches(b);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!telegramId || !fullName) {
      setError("Telegram ID va F.I.Sh talab qilinadi");
      return;
    }
    try {
      await createUser({
        telegramId,
        fullName,
        role,
        branchId: branchId || undefined,
      });
      setInfo("Xodim qo'shildi");
      setTelegramId("");
      setFullName("");
      await load();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Xatolik yuz berdi");
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <h1 className="text-xl font-bold text-gray-800 mt-2">Xodimlar</h1>

      <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl p-3">
        Eslatma: har bir xodimning haqiqiy Telegram ID raqami kerak (bot orqali{" "}
        <code>/start</code> yozgach, u @userinfobot yoki botning o'zidan olinadi).
        Hozircha test uchun ixtiyoriy raqam kiritishingiz mumkin.
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 border border-gray-100 space-y-3">
        {error && <p className="text-red-600 text-sm">{error}</p>}
        {info && <p className="text-green-600 text-sm">{info}</p>}
        <input
          value={telegramId}
          onChange={(e) => setTelegramId(e.target.value)}
          placeholder="Telegram ID (masalan: 123456789)"
          className="w-full border border-gray-200 rounded-xl p-3"
        />
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="F.I.Sh"
          className="w-full border border-gray-200 rounded-xl p-3"
        />
        <select
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3"
        >
          <option value="">— Filial tanlang —</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as any)}
          className="w-full border border-gray-200 rounded-xl p-3"
        >
          <option value="EMPLOYEE">Xodim</option>
          <option value="ADMIN">Administrator</option>
        </select>
        <button className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold">
          Xodim qo'shish
        </button>
      </form>

      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="bg-white rounded-xl p-3 border border-gray-100 flex justify-between text-sm">
            <div>
              <p className="font-medium">{u.fullName}</p>
              <p className="text-gray-500 text-xs">{u.branch?.name || "Filial biriktirilmagan"}</p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 self-start">{u.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
