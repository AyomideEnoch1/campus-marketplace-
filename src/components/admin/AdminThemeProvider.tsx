"use client";

import * as React from "react";

export type AdminTheme = "dark" | "light";

const STORAGE_KEY = "oja_admin_theme";

interface AdminThemeContextValue {
  theme: AdminTheme;
  isDark: boolean;
  isLight: boolean;
  setTheme: (next: AdminTheme) => void;
  toggleTheme: () => void;
}

const AdminThemeContext = React.createContext<AdminThemeContextValue>({
  theme: "dark",
  isDark: true,
  isLight: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function AdminThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Always dark by default (SSR & first visit)
  const [theme, setThemeState] = React.useState<AdminTheme>("dark");

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") {
        setThemeState(saved);
      }
    } catch {}
  }, []);

  const setTheme = React.useCallback((next: AdminTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  }, []);

  const toggleTheme = React.useCallback(() => {
    setThemeState((prev) => {
      const next: AdminTheme = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const value = React.useMemo<AdminThemeContextValue>(
    () => ({
      theme,
      isDark: theme === "dark",
      isLight: theme === "light",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <AdminThemeContext.Provider value={value}>
      <div
        data-admin-theme={theme}
        className="admin-dashboard-shell min-h-screen bg-neutral-950 text-neutral-100 flex flex-col md:flex-row pb-0 mb-0 transition-colors duration-200"
      >
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme(): AdminThemeContextValue {
  return React.useContext(AdminThemeContext);
}
