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
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            "Tizimga kirishda xatolik. Iltimos, Telegram orqali qayta oching."
        );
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
          <p className="text-2xl mb-3">⚠️</p>
          <p className="text-gray-800 font-medium">{error || "Foydalanuvchi topilmadi"}</p>
          <p className="text-gray-400 text-sm mt-2">Telegram orqali qayta urinib ko'ring</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <TelegramBackButtonManager />
      <div className="min-h-screen pb-20 bg-gray-50">
        {user.role === "EMPLOYEE" ? (
          <Routes>
            <Route path="/" element={<EmployeeHome />} />
            <Route path="/leave" element={<LeaveRequestPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="/branches" element={<AdminBranches />} />
            <Route path="/users" element={<AdminUsers />} />
            <Route path="/leave-requests" element={<AdminLeaveRequests />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}

        <BottomNav role={user.role} />
      </div>
    </BrowserRouter>
  );
}

function BottomNav({ role }: { role: "ADMIN" | "EMPLOYEE" }) {
  const employeeLinks = [
    { to: "/", label: "Bosh sahifa", icon: "🏠" },
    { to: "/leave", label: "Ruxsat", icon: "📝" },
  ];
  const adminLinks = [
    { to: "/", label: "Dashboard", icon: "📊" },
    { to: "/branches", label: "Filiallar", icon: "🏢" },
    { to: "/users", label: "Xodimlar", icon: "👥" },
    { to: "/leave-requests", label: "So'rovlar", icon: "📝" },
  ];
  const links = role === "EMPLOYEE" ? employeeLinks : adminLinks;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex justify-around py-2 z-50 safe-area-bottom">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end
          className={({ isActive }) =>
            `flex flex-col items-center text-xs px-3 py-1 rounded-lg transition-colors ${
              isActive ? "text-brand-600 font-semibold" : "text-gray-400"
            }`
          }
        >
          <span className="text-xl mb-0.5">{l.icon}</span>
          <span>{l.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
