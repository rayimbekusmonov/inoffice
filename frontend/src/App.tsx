import { useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { initTelegramApp, getInitData, showBackButton, hideBackButton } from "./telegram";
import { telegramLogin, AuthUser } from "./api/endpoints";
import { setAuthToken, getStoredToken } from "./api/client";

import EmployeeHome from "./pages/EmployeeHome";
import LeaveRequestPage from "./pages/LeaveRequestPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminBranches from "./pages/AdminBranches";
import AdminUsers from "./pages/AdminUsers";
import AdminLeaveRequests from "./pages/AdminLeaveRequests";
import { UserProfile } from "./pages/UserProfile";
import TeamDirectory from "./pages/TeamDirectory";
import { LanguageProvider, useLanguage } from "./i18n/LanguageContext";
import { AdminModeProvider, useAdminMode } from "./context/AdminModeContext";
import {
  IconHome,
  IconLeave,
  IconDashboard,
  IconBranches,
  IconUsers,
  IconUser,
  IconAlert,
  IconCrown,
} from "./components/Icons";

/** Telegram BackButton ni navigatsiyaga ulash (BrowserRouter ichida bo'lishi kerak) */
function TelegramBackButtonManager() {
  const location = useLocation();
  const navigate = useNavigate();
  const callbackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Root sahifada BackButton ko'rinmaydi
    const isRoot = location.pathname === "/";

    if (callbackRef.current) {
      hideBackButton(callbackRef.current);
      callbackRef.current = null;
    }

    if (!isRoot) {
      const cb = () => navigate(-1);
      callbackRef.current = cb;
      showBackButton(cb);
    }

    return () => {
      if (callbackRef.current) {
        hideBackButton(callbackRef.current);
        callbackRef.current = null;
      }
    };
  }, [location.pathname, navigate]);

  return null;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initTelegramApp();

    async function login() {
      try {
        const initData = getInitData();
        const { token, user } = await telegramLogin(initData);
        setAuthToken(token);
        setUser(user);
        localStorage.setItem("user", JSON.stringify(user));
      } catch (err: any) {
        console.error("Login error:", err);
        const errMsg =
          err?.response?.data?.message ||
          err?.message ||
          "Tizimga kirishda xatolik. Iltimos, Telegram orqali qayta oching.";
        setError(errMsg);
      } finally {
        setLoading(false);
      }
    }

    login();
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 text-gray-500 bg-gray-50">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm">Yuklanmoqda...</span>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="h-screen flex items-center justify-center p-6 text-center bg-gray-50">
        <div className="bg-white rounded-2xl p-6 shadow-sm max-w-sm w-full">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-amber-50 text-amber-500 border border-amber-200/80 flex items-center justify-center">
            <IconAlert className="w-6 h-6" />
          </div>
          <p className="text-gray-800 font-medium">{error || "Foydalanuvchi topilmadi"}</p>
          <p className="text-gray-400 text-sm mt-2">Telegram orqali qayta urinib ko'ring</p>
        </div>
      </div>
    );
  }

  return (
    <LanguageProvider>
      <AdminModeProvider currentUser={user} isAdminUser={user.role === "ADMIN" || user.role === "SUPER_ADMIN"}>
        <BrowserRouter>
          <TelegramBackButtonManager />
          <AppContent user={user} />
        </BrowserRouter>
      </AdminModeProvider>
    </LanguageProvider>
  );
}

function AppContent({ user }: { user: AuthUser }) {
  const { adminMode, setAdminMode, isAdminUser } = useAdminMode();
  const { t } = useLanguage();

  const isEffectiveEmployee = user.role === "EMPLOYEE" || adminMode === "EMPLOYEE";

  return (
    <div className="min-h-screen pb-20 bg-gray-50 relative">
      {/* Agar Admin bo'lsa va Xodim rejimida tursa, yuqorida boshqaruv banneri */}
      {isAdminUser && adminMode === "EMPLOYEE" && (
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white px-3.5 py-2.5 flex items-center justify-between text-xs shadow-md sticky top-0 z-50">
          <div className="flex items-center gap-2 font-semibold">
            <IconUser className="w-4 h-4 text-blue-200" />
            <span>{t("admin_in_employee_mode_notice")}</span>
          </div>
          <button
            onClick={() => setAdminMode("ADMIN")}
            className="px-3 py-1.5 bg-white text-indigo-900 hover:bg-blue-50 active:scale-95 rounded-xl font-bold shadow-xs transition flex items-center gap-1.5 text-[11px]"
          >
            <IconCrown className="w-3.5 h-3.5 text-amber-500" />
            <span>{t("switch_to_admin_mode")}</span>
          </button>
        </div>
      )}

      {isEffectiveEmployee ? (
        <Routes>
          <Route path="/" element={<EmployeeHome />} />
          <Route path="/team" element={<TeamDirectory />} />
          <Route path="/leave" element={<LeaveRequestPage />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/" element={<AdminDashboard />} />
          <Route path="/branches" element={<AdminBranches />} />
          <Route path="/users" element={<AdminUsers />} />
          <Route path="/leave-requests" element={<AdminLeaveRequests />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/team" element={<TeamDirectory />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}

      <BottomNav role={isEffectiveEmployee ? "EMPLOYEE" : "ADMIN"} />
    </div>
  );
}

function BottomNav({ role }: { role: "ADMIN" | "EMPLOYEE" }) {
  const { t } = useLanguage();

  const employeeLinks = [
    { to: "/", label: t("nav_home"), Icon: IconHome },
    { to: "/team", label: t("nav_team"), Icon: IconUsers },
    { to: "/leave", label: t("nav_leave"), Icon: IconLeave },
    { to: "/profile", label: t("nav_profile"), Icon: IconUser },
  ];
  const adminLinks = [
    { to: "/", label: t("nav_dashboard"), Icon: IconDashboard },
    { to: "/branches", label: t("nav_branches"), Icon: IconBranches },
    { to: "/users", label: t("nav_users"), Icon: IconUsers },
    { to: "/leave-requests", label: t("nav_requests"), Icon: IconLeave },
    { to: "/profile", label: t("nav_profile"), Icon: IconUser },
  ];
  const links = role === "EMPLOYEE" ? employeeLinks : adminLinks;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-gray-100 flex justify-around py-2.5 z-40 safe-area-bottom shadow-sm">
      {links.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `flex flex-col items-center text-[11px] font-medium px-3 py-1 rounded-xl transition-all duration-200 ${
              isActive
                ? "text-blue-600 font-semibold scale-105"
                : "text-gray-400 hover:text-gray-600"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`w-5 h-5 mb-1 transition-colors ${
                  isActive ? "text-blue-600" : "text-gray-400"
                }`}
              />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
