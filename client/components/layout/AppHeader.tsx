"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownSection,
  DropdownTrigger,
  Kbd,
} from "@heroui/react";
import {
  Activity,
  Bell,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  GitBranch,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Siren,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "@/contexts/AuthContext";
import { saasActions, useSaasStore } from "@/lib/saasStore";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface AppHeaderProps {
  onOpenMobileSidebar: () => void;
  onOpenSearch: () => void;
  onLogout: () => void;
}

export function AppHeader({ onOpenMobileSidebar, onOpenSearch, onLogout }: AppHeaderProps) {
  const router = useRouter();
  const { user } = useAuth();
  const store = useSaasStore();

  const currentBranch = store.branches.find((b) => b.id === store.currentBranchId) ?? store.branches[0];
  const unreadNotifications = store.notifications.filter((n) => !n.read);

  return (
    <header
      data-app-header
      className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-divider bg-content1/95 px-4 backdrop-blur-sm sm:px-6"
    >
      {/* Left: Mobile menu + Branding + Branch Selector */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          isIconOnly
          aria-label="Open menu"
          className="lg:hidden"
          size="sm"
          variant="light"
          onPress={onOpenMobileSidebar}
        >
          <Menu size={18} />
        </Button>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-xs font-semibold tracking-tight text-foreground">
            MedCare Cloud
          </span>
          <span className="text-foreground-300">/</span>
        </div>

        {/* Branch Selector */}
        <Dropdown>
          <DropdownTrigger>
            <Button
              className="h-8 border border-divider bg-default-50/70 px-2.5 text-xs font-medium text-foreground"
              size="sm"
              startContent={<GitBranch size={13} className="text-[#0D9488]" />}
              endContent={<ChevronDown size={13} className="text-foreground-400" />}
              variant="flat"
            >
              <span className="max-w-[140px] truncate sm:max-w-[200px]">
                {currentBranch?.name ?? "Select Branch"}
              </span>
            </Button>
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Select hospital branch"
            onAction={(key) => {
              if (key === "manage-branches") {
                router.push("/dashboard/branches");

                return;
              }
              const nextBranch = store.branches.find((b) => b.id === String(key));

              if (nextBranch) {
                saasActions.switchBranch(nextBranch.id);
                toast.success(`Switched to ${nextBranch.name}`);
              }
            }}
          >
            <DropdownSection showDivider title="Hospital Branches">
              {store.branches.map((branch) => (
                <DropdownItem
                  key={branch.id}
                  description={`${branch.code} · ${branch.city} · ${branch.bedsOccupied}/${branch.bedsTotal} beds`}
                  endContent={branch.id === store.currentBranchId ? <Check size={14} className="text-[#0D9488]" /> : null}
                >
                  {branch.name}
                </DropdownItem>
              ))}
            </DropdownSection>
            <DropdownSection>
              <DropdownItem key="manage-branches">Manage Branches</DropdownItem>
            </DropdownSection>
          </DropdownMenu>
        </Dropdown>
      </div>

      {/* Right: Search, Quick Actions, Notifications, Profile */}
      <div className="flex items-center gap-2">
        {/* Global Search */}
        <Button
          className="hidden h-8 border border-divider bg-default-50/60 px-2.5 text-xs text-foreground-500 md:inline-flex"
          size="sm"
          startContent={<Search size={13} />}
          endContent={<Kbd className="text-[10px]" keys={["command"]}>K</Kbd>}
          variant="flat"
          onPress={onOpenSearch}
        >
          Global Search
        </Button>

        {/* Quick Actions */}
        <Dropdown>
          <DropdownTrigger>
            <Button
              className="h-8 bg-[#0D9488] px-3 text-xs font-medium text-white"
              size="sm"
              startContent={<Plus size={14} />}
              endContent={<ChevronDown size={13} />}
            >
              <span className="hidden sm:inline">Quick Action</span>
            </Button>
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Quick actions"
            onAction={(key) => {
              switch (key) {
                case "patient":
                  router.push("/dashboard/patients?action=new");
                  break;
                case "appointment":
                  router.push("/dashboard/appointments?action=new");
                  break;
                case "opd":
                  router.push("/dashboard/opd");
                  break;
                case "emergency":
                  router.push("/dashboard/emergency");
                  break;
                default:
                  break;
              }
            }}
          >
            <DropdownItem key="patient" startContent={<UserPlus size={15} />}>
              Register Patient
            </DropdownItem>
            <DropdownItem key="appointment" startContent={<CalendarPlus size={15} />}>
              Book Appointment
            </DropdownItem>
            <DropdownItem key="opd" startContent={<Activity size={15} />}>
              Open OPD Workspace
            </DropdownItem>
            <DropdownItem key="emergency" className="text-danger" color="danger" startContent={<Siren size={15} />}>
              Emergency Triage Desk
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>

        {/* Notifications Dropdown */}
        <Dropdown placement="bottom-end">
          <DropdownTrigger>
            <Button
              isIconOnly
              aria-label="Notifications"
              className="relative h-8 w-8 border border-divider"
              size="sm"
              variant="bordered"
            >
              <Bell size={15} />
              {unreadNotifications.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-semibold text-white">
                  {unreadNotifications.length}
                </span>
              )}
            </Button>
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Notifications panel"
            className="w-80"
            onAction={(key) => {
              if (key === "mark-all") {
                saasActions.markAllNotificationsRead();
                toast.success("All notifications marked as read");

                return;
              }
              if (key === "all-alerts") {
                router.push("/dashboard/alerts");

                return;
              }
              const target = store.notifications.find((n) => n.id === String(key));

              if (target) {
                saasActions.markNotificationRead(target.id);
                if (target.href) router.push(target.href);
              }
            }}
          >
            <DropdownSection showDivider title={`Notifications (${unreadNotifications.length} unread)`}>
              {store.notifications.slice(0, 5).map((n) => (
                <DropdownItem
                  key={n.id}
                  description={n.message}
                  endContent={!n.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-[#0D9488]" /> : null}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs ${n.read ? "font-normal text-foreground-600" : "font-semibold text-foreground"}`}>
                      {n.title}
                    </span>
                    <StatusBadge status={n.type === "critical" ? "Critical" : n.type === "warning" ? "Pending" : n.type === "success" ? "Completed" : "Confirmed"} />
                  </div>
                </DropdownItem>
              ))}
            </DropdownSection>
            <DropdownSection>
              <DropdownItem key="mark-all" startContent={<CheckCheck size={14} />}>
                Mark all as read
              </DropdownItem>
              <DropdownItem key="all-alerts" startContent={<Bell size={14} />}>
                Open Communication Center
              </DropdownItem>
            </DropdownSection>
          </DropdownMenu>
        </Dropdown>

        {/* User Profile Dropdown */}
        <Dropdown placement="bottom-end">
          <DropdownTrigger>
            <button
              className="flex items-center gap-2 rounded-lg border border-divider px-2 py-1 text-left transition-colors hover:bg-default-100"
              type="button"
            >
              <Avatar className="h-6 w-6 text-[10px]" name={user?.username} size="sm" />
              <span className="hidden text-xs font-medium text-foreground sm:inline">
                {user?.name || user?.username}
              </span>
              <ChevronDown size={13} className="text-foreground-400" />
            </button>
          </DropdownTrigger>
          <DropdownMenu aria-label="Profile actions">
            <DropdownItem key="portal" startContent={<ExternalLink size={14} />} onPress={() => router.push("/portal")}>
              Patient Portal
            </DropdownItem>
            <DropdownItem key="settings" startContent={<Settings size={14} />} onPress={() => router.push("/dashboard/settings")}>
              Account Settings
            </DropdownItem>
            <DropdownItem key="logout" color="danger" startContent={<LogOut size={14} />} onPress={onLogout}>
              Sign Out
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>
      </div>
    </header>
  );
}
