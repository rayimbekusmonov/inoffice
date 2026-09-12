import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
} from "react-router-dom";
import { initTelegramApp, getInitData } from "./telegram";
import { telegramLogin, AuthUser } from "./api/endpoints";
import { setAuthToken, getStoredToken } from "./api/client";

import EmployeeHome from "./pages/EmployeeHome";
import LeaveRequestPage from "./pages/LeaveRequestPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminBranches from "./pages/AdminBranches";
import AdminUsers from "./pages/AdminUsers";
import AdminLeaveRequests from "./pages/AdminLeaveRequests";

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

    if (getStoredToken()) {
      // Oldindan token bo'lsa ham, xavfsizlik uchun qayta login qilamiz
      login();
    } else {
      login();
    }
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center text-gray-500">
        Yuklanmoqda...
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="h-screen flex items-center justify-center p-6 text-center">
        <p className="text-red-600">{error || "Foydalanuvchi topilmadi"}</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen pb-20">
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
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex justify-around py-2 max-w-2xl mx-auto">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end
          className={({ isActive }) =>
            `flex flex-col items-center text-xs px-3 py-1 rounded-lg ${
              isActive ? "text-brand-600 font-semibold" : "text-gray-400"
            }`
          }
        >
          <span className="text-lg">{l.icon}</span>
          {l.label}
        </NavLink>
      ))}
    </nav>
  );
}
