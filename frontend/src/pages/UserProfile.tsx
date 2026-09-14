import React, { useEffect, useState, useRef } from "react";
import { getProfile, updateProfile, uploadAvatar, UserProfile as UserProfileType } from "../api/endpoints";
import {
  IconUser,
  IconCamera,
  IconLogOut,
  IconCheck,
  IconAlert,
  IconClock,
  IconMapPin,
  IconRefresh,
} from "../components/Icons";

export function UserProfile() {
  const [profile, setProfile] = useState<UserProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Edit form state
  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    setMessage(null);
    try {
      const data = await getProfile();
      setProfile(data);
      setFullName(data.fullName || "");
      setNickname(data.nickname || "");
      setPhoneNumber(data.phoneNumber || "");
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Profil ma'lumotlarini yuklashda xatolik yuz berdi",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      setMessage({ type: "error", text: "To'liq ism bo'sh bo'lishi mumkin emas" });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateProfile({
        fullName: profile?.role === "ADMIN" ? fullName.trim() : undefined,
        nickname: nickname.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
      });
      setProfile(updated);
      // Agar localStorage da saqlangan user bo'lsa yangilaymiz
      const stored = localStorage.getItem("user");
      if (stored) {
        try {
          const u = JSON.parse(stored);
          localStorage.setItem(
            "user",
            JSON.stringify({
              ...u,
              fullName: updated.fullName,
              nickname: updated.nickname,
              avatarUrl: updated.avatarUrl,
            })
          );
        } catch {
          // ignore
        }
      }
      setMessage({ type: "success", text: "Profil muvaffaqiyatli saqlandi!" });
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Profilni saqlashda xatolik yuz berdi",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Fayl hajmi tekshiruvi (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "Rasm hajmi 5MB dan oshmasligi kerak" });
      return;
    }

    setUploadingAvatar(true);
    setMessage(null);
    try {
      const res = await uploadAvatar(file);
      if (profile) {
        setProfile({ ...profile, avatarUrl: res.avatarUrl });
      }
      // localStorage yangilash
      const stored = localStorage.getItem("user");
      if (stored) {
        try {
          const u = JSON.parse(stored);
          localStorage.setItem("user", JSON.stringify({ ...u, avatarUrl: res.avatarUrl }));
        } catch {
          // ignore
        }
      }
      setMessage({ type: "success", text: "Profil rasmi yangilandi!" });
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Rasm yuklashda xatolik yuz berdi",
      });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleLogout() {
    if (window.confirm("Tizimdan chiqmoqchimisiz?")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
  }

  function formatTime(isoString: string | null) {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString("uz-UZ", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Tashkent",
      });
    } catch {
      return "—";
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-400">
        <IconRefresh className="w-8 h-8 animate-spin text-indigo-500" />
        <p className="text-sm">Profil ma'lumotlari yuklanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-12">
      {/* Alert banner */}
      {message && (
        <div
          className={`flex items-center gap-3 p-4 rounded-2xl border text-sm animate-fade-in ${
            message.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          {message.type === "success" ? (
            <IconCheck className="w-5 h-5 flex-shrink-0" />
          ) : (
            <IconAlert className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="flex-1 font-medium">{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            className="text-xs opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-800/80 to-slate-900/90 border border-slate-700/60 p-6 shadow-xl backdrop-blur-md">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Avatar container with upload button */}
          <div className="relative group">
            <div className="w-24 h-24 rounded-full border-2 border-indigo-500/40 p-1 shadow-lg shadow-indigo-500/10 bg-slate-950 flex items-center justify-center overflow-hidden">
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white text-2xl font-bold">
                  {profile?.fullName ? profile.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
            </div>

            {/* Camera action overlay/badge */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Profil rasmini o'zgartirish"
              className="absolute bottom-0 right-0 p-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-500 active:scale-95 transition-all shadow-md border-2 border-slate-900 disabled:opacity-50"
              title="Rasm yuklash"
            >
              {uploadingAvatar ? (
                <IconRefresh className="w-4 h-4 animate-spin" />
              ) : (
                <IconCamera className="w-4 h-4" />
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {/* User Info Details */}
          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {profile?.fullName}
              </h2>
              {profile?.nickname && (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  @{profile.nickname}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
              <span
                className={`px-2.5 py-0.5 rounded-full font-medium ${
                  profile?.role === "ADMIN"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                }`}
              >
                {profile?.role === "ADMIN" ? "Administrator" : "Xodim"}
              </span>

              {profile?.branch && (
                <span className="flex items-center gap-1 text-slate-400 bg-slate-800/80 px-2.5 py-0.5 rounded-full border border-slate-700/50">
                  <IconMapPin className="w-3 h-3 text-indigo-400" />
                  {profile.branch.name}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 pt-1">
              Telegram ID: <span className="font-mono text-slate-300">{profile?.telegramId}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Edit Form Card */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-800">
          <IconUser className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-white">Shaxsiy ma'lumotlar</h3>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-300">
                To'liq ism-familiya (F.I.Sh) {profile?.role === "ADMIN" && <span className="text-rose-400">*</span>}
              </label>
              {profile?.role !== "ADMIN" && (
                <span className="text-[10px] text-slate-400 flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700/50">
                  🔒 Faqat admin o'zgartira oladi
                </span>
              )}
            </div>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={profile?.role !== "ADMIN"}
              required={profile?.role === "ADMIN"}
              placeholder="Masalan: Azizbek Karimov"
              className={`w-full bg-slate-950/80 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 transition-all ${
                profile?.role !== "ADMIN"
                  ? "border-slate-800 opacity-75 cursor-not-allowed text-slate-400"
                  : "border-slate-700/80 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              }`}
            />
            {profile?.role !== "ADMIN" && (
              <p className="text-[11px] text-slate-500 mt-1">
                Rasmiy F.I.Sh oylik tabel hisoboti uchun xizmat qiladi. O'zingizni ifodalash uchun quyida taxallus (@) qo'yishingiz mumkin.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Taxallus / Nikneym (ixtiyoriy)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-sm text-slate-500 font-medium">@</span>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="aziz_dev"
                maxLength={50}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Admin va jamoa a'zolari sizni ushbu taxallus orqali ham tanib olishlari mumkin
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Telefon raqami (ixtiyoriy)
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+998 90 123 45 67"
              maxLength={30}
              className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-medium py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/25 active:scale-[0.99] transition-all disabled:opacity-60 text-sm"
            >
              {saving ? (
                <>
                  <IconRefresh className="w-4 h-4 animate-spin" />
                  Saqlanmoqda...
                </>
              ) : (
                <>
                  <IconCheck className="w-4 h-4" />
                  O'zgarishlarni saqlash
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Work Regime Details Card */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-800">
          <IconClock className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-white">Ish rejimi va sozlamalar</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block mb-1">Ish boshlanish vaqti</span>
            <span className="text-base font-semibold text-white">
              {formatTime(profile?.workStartTime || null)}
            </span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block mb-1">Ish tugash vaqti</span>
            <span className="text-base font-semibold text-white">
              {formatTime(profile?.workEndTime || null)}
            </span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block mb-1">Kechikish uchun ruxsat</span>
            <span className="text-base font-semibold text-white">
              {profile?.gracePeriodMinutes ?? 15} daqiqa
            </span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
            <span className="text-xs text-slate-400 block mb-1">Biriktirilgan filial</span>
            <span className="text-base font-semibold text-white">
              {profile?.branch?.name || "Biriktirilmagan"}
            </span>
            {profile?.branch?.radiusMeters && (
              <span className="text-[11px] text-slate-400 block mt-0.5">
                (Radius: {profile.branch.radiusMeters} metr)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Logout button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 font-medium py-3 px-4 rounded-2xl active:scale-[0.99] transition-all text-sm"
        >
          <IconLogOut className="w-4 h-4" />
          Tizimdan chiqish
        </button>
      </div>
    </div>
  );
}
