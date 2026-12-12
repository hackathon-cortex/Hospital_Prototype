"use client";

import React, { useEffect, useState } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar, Dropdown, DropdownItem, DropdownMenu, DropdownTrigger, Kbd, Tooltip } from "@heroui/react";
import {
  Activity,
  BarChart3,
  BedDouble,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ClipboardCheck,
  Droplets,
  ExternalLink,
  FlaskConical,
  GitBranch,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Receipt,
  Scan,
  Scissors,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Siren,
  Stethoscope,
  Sun,
  UserCheck,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";

import HospitalSwitcher from "@/components/HospitalSwitcher";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { roleName } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  resource?: string;
  badge?: number;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export function buildSidebarGroups(alertCount: number): NavGroup[] {
  return [
    {
      id: "workspace",
      label: "WORKSPACE",
      items: [
        { label: "Overview", href: "/dashboard", icon: <LayoutDashboard size={17} /> },
        { label: "Hospital Administration", href: "/dashboard/hospitals", icon: <Building2 size={17} />, resource: "hospital" },
        { label: "Branch Management", href: "/dashboard/branches", icon: <GitBranch size={17} /> },
        { label: "Departments", href: "/dashboard/departments", icon: <ClipboardCheck size={17} />, resource: "departments" },
      ],
    },
    {
      id: "clinical",
      label: "CLINICAL OPERATIONS",
      items: [
        { label: "Patient Management", href: "/dashboard/patients", icon: <Users size={17} />, resource: "patients" },
        { label: "Doctor Management", href: "/dashboard/doctors", icon: <Stethoscope size={17} /> },
        { label: "Appointment Management", href: "/dashboard/appointments", icon: <CalendarDays size={17} />, resource: "appointments" },
        { label: "OPD", href: "/dashboard/opd", icon: <Activity size={17} /> },
        { label: "IPD & Wards", href: "/dashboard/ipd", icon: <BedDouble size={17} /> },
        { label: "Emergency", href: "/dashboard/emergency", icon: <Siren size={17} /> },
        { label: "Laboratory", href: "/dashboard/tests", icon: <FlaskConical size={17} />, resource: "tests" },
        { label: "Radiology", href: "/dashboard/radiology", icon: <Scan size={17} /> },
        { label: "Pharmacy", href: "/dashboard/medications", icon: <Pill size={17} />, resource: "medications" },
        { label: "Operation Theatre", href: "/dashboard/surgeries", icon: <Scissors size={17} />, resource: "surgeries" },
        { label: "ICU", href: "/dashboard/icu", icon: <HeartPulse size={17} /> },
        { label: "Blood Bank", href: "/dashboard/blood-bank", icon: <Droplets size={17} />, resource: "blood_bank" },
      ],
    },
    {
      id: "business",
      label: "BUSINESS OPERATIONS",
      items: [
        { label: "Billing & Finance", href: "/dashboard/billing", icon: <Receipt size={17} />, resource: "billing" },
        { label: "Insurance & Claims", href: "/dashboard/insurance", icon: <ShieldCheck size={17} />, resource: "insurance" },
        { label: "Inventory & Procurement", href: "/dashboard/inventory", icon: <Package size={17} />, resource: "medications" },
        { label: "HR & Workforce", href: "/dashboard/staff", icon: <UserCheck size={17} />, resource: "staff" },
      ],
    },
    {
      id: "engagement",
      label: "ENGAGEMENT",
      items: [
        {
          label: "Communication Management",
          href: "/dashboard/alerts",
          icon: <MessageSquare size={17} />,
          resource: "notifications",
          badge: alertCount > 0 ? alertCount : undefined,
        },
        { label: "Reports & Analytics", href: "/dashboard/reports", icon: <BarChart3 size={17} />, resource: "reports" },
      ],
    },
    {
      id: "system",
      label: "SYSTEM",
      items: [
        { label: "Audit Logs", href: "/dashboard/audit-logs", icon: <ScrollText size={17} /> },
        { label: "Settings", href: "/dashboard/settings", icon: <Settings size={17} /> },
      ],
    },
  ];
}

interface AppSidebarProps {
  collapsed: boolean;
  sidebarOpen: boolean;
  isMobile: boolean;
  alertCount: number;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onOpenSearch: () => void;
  onLogout: () => void;
}

export function AppSidebar({
  collapsed,
  sidebarOpen,
  isMobile,
  alertCount,
  onToggleCollapse,
  onCloseMobile,
  onOpenSearch,
  onLogout,
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, can } = useAuth();
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    workspace: true,
    clinical: true,
    business: true,
    engagement: true,
    system: true,
  });

  const groups = buildSidebarGroups(alertCount)
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.resource || can(`${item.resource}.view`)),
    }))
    .filter((g) => g.items.length > 0);

  const isActiveRoute = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname === href || pathname?.startsWith(`${href}/`);

  useEffect(() => {
    const activeGroup = groups.find((g) => g.items.some((item) => isActiveRoute(item.href)));

    if (activeGroup && !openGroups[activeGroup.id]) {
      setOpenGroups((prev) => ({ ...prev, [activeGroup.id]: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getUserRole = () => {
    if (!user) return t("user.guest");
    if (user.accessRole) return roleName(t, user.accessRole as any);
    switch (user.permLevel) {
      case 3:
        return t("user.admin");
      case 2:
        return t("user.doctor");
      case 1:
        return t("user.nurse");
      default:
        return t("user.user");
    }
  };

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const themeIcon =
    theme === "light" ? <Sun className="h-4 w-4" /> : theme === "dark" ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />;

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-40 w-72 shrink-0 border-r border-divider bg-content1
        transition-[transform,width] duration-200 ease-out lg:static lg:translate-x-0
        ${collapsed ? "lg:w-[68px]" : "lg:w-64"}
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
      `}
    >
      <nav aria-label="Primary navigation" className="flex h-full flex-col">
        {/* Brand & Hospital Context */}
        <div className={`flex h-14 shrink-0 items-center gap-2.5 border-b border-divider px-4 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
          <span
            aria-hidden
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0F172A] text-white dark:bg-[#0D9488]"
          >
            <svg fill="none" height="15" viewBox="0 0 16 16" width="15">
              <path d="M8 2v12M2 8h12" stroke="currentColor" strokeLinecap="round" strokeWidth="2.25" />
            </svg>
          </span>
          <div className={`flex min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
            <HospitalSwitcher fallback="MedCare Enterprise" />
          </div>
        </div>

        {/* Search Trigger */}
        <div className={`px-3 py-2.5 ${collapsed ? "lg:px-[14px]" : ""}`}>
          <Tooltip content="Quick search (⌘K)" isDisabled={!collapsed} placement="right">
            <button
              className={`flex h-9 w-full items-center gap-2 rounded-lg border border-divider bg-default-50/50 px-2.5 text-sm text-foreground-500 transition-colors hover:bg-default-100 ${
                collapsed ? "lg:justify-center lg:px-0" : ""
              }`}
              type="button"
              onClick={onOpenSearch}
            >
              <Search size={15} className="shrink-0" />
              <span className={`flex-1 truncate text-left text-xs ${collapsed ? "lg:hidden" : ""}`}>
                Search modules & patients…
              </span>
              <Kbd className={`hidden text-[10px] ${collapsed ? "" : "lg:inline-flex"}`} keys={["command"]}>
                K
              </Kbd>
            </button>
          </Tooltip>
        </div>

        {/* Collapsible Navigation Groups */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {groups.map((group, idx) => {
            const expanded = openGroups[group.id] ?? true;

            return (
              <div key={group.id} className={idx === 0 ? "mt-1" : "mt-4"}>
                {!collapsed ? (
                  <button
                    aria-expanded={expanded}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-400 transition-colors hover:text-foreground-600"
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                  >
                    <span>{group.label}</span>
                    {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                ) : (
                  idx > 0 && <div className="mx-2 mb-2 hidden border-t border-divider lg:block" />
                )}

                {(expanded || collapsed) && (
                  <ul className="mt-1 space-y-0.5">
                    {group.items.map((item) => {
                      const active = isActiveRoute(item.href);

                      return (
                        <li key={item.href}>
                          <Tooltip content={item.label} isDisabled={!collapsed} placement="right">
                            <NextLink
                              aria-current={active ? "page" : undefined}
                              className={`
                                relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors
                                ${collapsed ? "lg:justify-center lg:px-0" : ""}
                                ${
                                  active
                                    ? "bg-[#0D9488]/10 font-semibold text-[#0D9488] dark:bg-[#0D9488]/20 dark:text-[#2DD4BF]"
                                    : "text-foreground-600 hover:bg-default-100 hover:text-foreground"
                                }
                              `}
                              href={item.href}
                              onClick={() => isMobile && onCloseMobile()}
                            >
                              {active && !collapsed && (
                                <span
                                  aria-hidden
                                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#0D9488]"
                                />
                              )}
                              <span className={`shrink-0 ${active ? "text-[#0D9488] dark:text-[#2DD4BF]" : "text-foreground-400"}`}>
                                {item.icon}
                              </span>
                              <span className={`flex-1 truncate ${collapsed ? "lg:hidden" : ""}`}>
                                {item.label}
                              </span>
                              {item.badge && !collapsed && (
                                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-semibold text-white">
                                  {item.badge}
                                </span>
                              )}
                              {item.badge && collapsed && (
                                <span className="absolute right-2 top-1.5 hidden h-2 w-2 rounded-full bg-danger lg:block" />
                              )}
                            </NextLink>
                          </Tooltip>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-divider p-3">
          {!collapsed && (
            <NextLink
              className="mb-2 flex h-8 items-center justify-between rounded-lg border border-divider bg-default-50/70 px-2.5 text-xs font-medium text-foreground-600 transition-colors hover:bg-default-100 hover:text-foreground"
              href="/portal"
            >
              <span>Patient Portal</span>
              <ExternalLink size={12} />
            </NextLink>
          )}

          <button
            className={`mb-2 hidden h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-xs text-foreground-400 transition-colors hover:bg-default-100 hover:text-foreground lg:flex ${
              collapsed ? "justify-center px-0" : ""
            }`}
            type="button"
            onClick={onToggleCollapse}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            {!collapsed && <span>Collapse sidebar</span>}
          </button>

          <Dropdown placement="top-start">
            <DropdownTrigger>
              <button
                className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-default-100 ${
                  collapsed ? "lg:justify-center" : ""
                }`}
                type="button"
              >
                <Avatar className="h-8 w-8 shrink-0 text-xs" name={user?.username} size="sm" />
                <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
                  <p className="truncate text-xs font-semibold leading-tight text-foreground">{user?.name || user?.username}</p>
                  <p className="truncate text-[11px] text-foreground-400">{getUserRole()}</p>
                </div>
                <ChevronsUpDown className={`shrink-0 text-foreground-400 ${collapsed ? "lg:hidden" : ""}`} size={14} />
              </button>
            </DropdownTrigger>
            <DropdownMenu aria-label="User menu">
              <DropdownItem key="portal" startContent={<ExternalLink size={14} />} onPress={() => router.push("/portal")}>
                Open Patient Portal
              </DropdownItem>
              <DropdownItem key="theme" startContent={themeIcon} onPress={cycleTheme}>
                Theme: {theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System"}
              </DropdownItem>
              <DropdownItem key="settings" startContent={<Settings size={14} />} onPress={() => router.push("/dashboard/settings")}>
                Settings
              </DropdownItem>
              <DropdownItem key="logout" color="danger" startContent={<LogOut size={14} />} onPress={onLogout}>
                Sign Out
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
      </nav>
    </aside>
  );
}
