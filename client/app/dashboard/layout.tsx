"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";

import CommandPalette from "@/components/CommandPalette";
import NoAccess from "@/components/NoAccess";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar, buildSidebarGroups } from "@/components/layout/AppSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { dashboardAPI } from "@/lib/api";
import { roleName } from "@/lib/roles";
import { useSaasStore } from "@/lib/saasStore";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const RESOURCE_BY_PATH: Record<string, string> = {
  "/dashboard/patients": "patients",
  "/dashboard/appointments": "appointments",
  "/dashboard/visits": "visits",
  "/dashboard/medical-records": "treatments",
  "/dashboard/tests": "tests",
  "/dashboard/treatments": "treatments",
  "/dashboard/prescriptions": "prescriptions",
  "/dashboard/surgeries": "surgeries",
  "/dashboard/staff": "staff",
  "/dashboard/departments": "departments",
  "/dashboard/rooms": "rooms",
  "/dashboard/shifts": "shifts",
  "/dashboard/surgery-teams": "surgery_teams",
  "/dashboard/medications": "medications",
  "/dashboard/equipment": "equipment",
  "/dashboard/inventory": "medications",
  "/dashboard/alerts": "notifications",
  "/dashboard/complaints": "complaints",
  "/dashboard/feedback": "feedback",
  "/dashboard/insurance": "insurance",
  "/dashboard/hospital": "hospital",
  "/dashboard/analytics": "analytics",
  "/dashboard/reports": "reports",
  "/dashboard/roles": "roles",
  "/dashboard/hospitals": "hospital",
  "/dashboard/billing": "billing",
  "/dashboard/blood-bank": "blood_bank",
  "/dashboard/maintenance": "maintenance",
  "/dashboard/incidents": "incidents",
  "/dashboard/ambulances": "ambulances",
};

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [apiAlertCount, setApiAlertCount] = useState(0);

  const { user, logout, can, loading: authLoading } = useAuth();
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const saas = useSaasStore();

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      try {
        localStorage.setItem("sidebar-collapsed", prev ? "0" : "1");
      } catch {}

      return !prev;
    });
  };

  const requiredResource = Object.entries(RESOURCE_BY_PATH).find(
    ([path]) => pathname === path || pathname?.startsWith(`${path}/`)
  )?.[1];
  const blocked = !!user && !!requiredResource && !can(`${requiredResource}.view`);

  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 1024;

      setIsMobile(mobile);
      if (!mobile) setSidebarOpen(false);
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);

    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  useEffect(() => {
    const loadAlertCount = async () => {
      try {
        const response = await dashboardAPI.getAlerts();
        const unreadAlerts = response.data.alerts?.filter((alert: any) => !alert.isRead) || [];

        setApiAlertCount(unreadAlerts.length);
      } catch {
        setApiAlertCount(0);
      }
    };

    if (user) {
      loadAlertCount();
      const interval = setInterval(loadAlertCount, 30000);

      return () => clearInterval(interval);
    }
  }, [user]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
      if (e.key === "Escape" && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen]);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const totalUnreadAlerts =
    apiAlertCount > 0 ? apiAlertCount : saas.notifications.filter((n) => !n.read).length;

  const activeNavLabel = buildSidebarGroups(totalUnreadAlerts)
    .flatMap((g) => g.items)
    .find((item) =>
      item.href === "/dashboard"
        ? pathname === item.href
        : pathname === item.href || pathname?.startsWith(`${item.href}/`)
    )?.label;

  useEffect(() => {
    document.title = activeNavLabel ? `${activeNavLabel} · MedCare Enterprise` : "MedCare Enterprise";
  }, [activeNavLabel]);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen overflow-hidden">
        <AppSidebar
          alertCount={totalUnreadAlerts}
          collapsed={collapsed}
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          onLogout={handleLogout}
          onOpenSearch={() => setCommandPaletteOpen(true)}
          onToggleCollapse={toggleCollapsed}
        />

        {isMobile && (
          <button
            aria-label="Close navigation menu"
            className={`fixed inset-0 z-30 bg-black/40 transition-opacity duration-200 lg:hidden ${
              sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
            type="button"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <AppHeader
            onLogout={handleLogout}
            onOpenMobileSidebar={() => setSidebarOpen(true)}
            onOpenSearch={() => setCommandPaletteOpen(true)}
          />

          <main className="flex-1 overflow-y-auto bg-[#F8FAFC] dark:bg-background">
            <div className="mx-auto max-w-[1440px] p-4 sm:p-6">
              <React.Suspense fallback={null}>
                {authLoading || !user ? null : blocked ? (
                  <NoAccess
                    permission={`${requiredResource}.view`}
                    roleName={roleName(t, user.accessRole as any)}
                  />
                ) : (
                  children
                )}
              </React.Suspense>
            </div>
          </main>
        </div>
      </div>

      <CommandPalette
        isOpen={commandPaletteOpen}
        theme={theme}
        user={user}
        onClose={() => setCommandPaletteOpen(false)}
        onLogout={handleLogout}
        onThemeChange={cycleTheme}
      />
    </div>
  );
}
