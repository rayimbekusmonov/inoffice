import React, { createContext, useContext, useState } from "react";
import { AuthUser } from "../api/endpoints";

interface AdminModeContextType {
  adminMode: "ADMIN" | "EMPLOYEE";
  setAdminMode: (mode: "ADMIN" | "EMPLOYEE") => void;
  toggleAdminMode: () => void;
  isAdminUser: boolean;
  isSuperAdmin: boolean;
  currentUser: AuthUser | null;
}

const AdminModeContext = createContext<AdminModeContextType>({
  adminMode: "ADMIN",
  setAdminMode: () => {},
  toggleAdminMode: () => {},
  isAdminUser: false,
  isSuperAdmin: false,
  currentUser: null,
});

export const useAdminMode = () => useContext(AdminModeContext);

export function AdminModeProvider({
  children,
  isAdminUser,
  currentUser,
}: {
  children: React.ReactNode;
  isAdminUser: boolean;
  currentUser?: AuthUser | null;
}) {
  const [adminMode, setModeState] = useState<"ADMIN" | "EMPLOYEE">(() => {
    const saved = localStorage.getItem("admin_mode_preference");
    return saved === "EMPLOYEE" ? "EMPLOYEE" : "ADMIN";
  });

  const resolvedUser = currentUser ?? (() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })();

  const isSuperAdmin = resolvedUser?.role === "SUPER_ADMIN";

  const setAdminMode = (mode: "ADMIN" | "EMPLOYEE") => {
    setModeState(mode);
    localStorage.setItem("admin_mode_preference", mode);
  };

  const toggleAdminMode = () => {
    setAdminMode(adminMode === "ADMIN" ? "EMPLOYEE" : "ADMIN");
  };

  return (
    <AdminModeContext.Provider
      value={{
        adminMode: isAdminUser ? adminMode : "EMPLOYEE",
        setAdminMode,
        toggleAdminMode,
        isAdminUser,
        isSuperAdmin,
        currentUser: resolvedUser,
      }}
    >
      {children}
    </AdminModeContext.Provider>
  );
}

