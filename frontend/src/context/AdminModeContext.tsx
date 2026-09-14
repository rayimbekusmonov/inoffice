import React, { createContext, useContext, useState } from "react";

interface AdminModeContextType {
  adminMode: "ADMIN" | "EMPLOYEE";
  setAdminMode: (mode: "ADMIN" | "EMPLOYEE") => void;
  toggleAdminMode: () => void;
  isAdminUser: boolean;
}

const AdminModeContext = createContext<AdminModeContextType>({
  adminMode: "ADMIN",
  setAdminMode: () => {},
  toggleAdminMode: () => {},
  isAdminUser: false,
});

export const useAdminMode = () => useContext(AdminModeContext);

export function AdminModeProvider({
  children,
  isAdminUser,
}: {
  children: React.ReactNode;
  isAdminUser: boolean;
}) {
  const [adminMode, setModeState] = useState<"ADMIN" | "EMPLOYEE">(() => {
    const saved = localStorage.getItem("admin_mode_preference");
    return saved === "EMPLOYEE" ? "EMPLOYEE" : "ADMIN";
  });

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
      }}
    >
      {children}
    </AdminModeContext.Provider>
  );
}
