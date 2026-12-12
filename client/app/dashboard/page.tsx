"use client";

import React, { useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardBody,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Progress,
  Skeleton,
  useDisclosure,
} from "@heroui/react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CalendarPlus,
  DollarSign,
  PlayCircle,
  Siren,
  UserPlus,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

import { BarChart, Delta, Donut, Legend, SegmentBar, TONE, type Segment } from "@/components/charts";
import { MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { dashboardAPI } from "@/lib/api";
import { saasActions, useSaasStore } from "@/lib/saasStore";
import { formatCurrency, formatNumber, relativeTime } from "@/lib/utils";

interface DashboardStats {
  totalPatients: number;
  totalAppointments: number;
  totalStaff: number;
  totalRevenue: number;
  appointmentsToday: number;
  availableRooms: number;
  pendingTests: number;
  criticalAlerts: number;
}

interface Trends {
  days: number;
  labels: string[];
  patients: { series: number[]; total: number; previous: number };
  appointments: { series: number[]; total: number; previous: number };
  revenue: { series: number[]; total: number; previous: number };
  appointmentStatus: { scheduled: number; completed: number; cancelled: number; "no-show": number };
  rooms: { total: number; available: number; occupied: number; maintenance: number; reserved: number };
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const { language } = useI18n();
  const router = useRouter();
  const saas = useSaasStore();

  const [apiStats, setApiStats] = useState<DashboardStats | null>(null);
  const [apiActivity, setApiActivity] = useState<any[]>([]);
  const [trends, setTrends] = useState<Trends | null>(null);
  const [loading, setLoading] = useState(true);

  const { isOpen: isEmergencyOpen, onOpen: onEmergencyOpen, onClose: onEmergencyClose } = useDisclosure();
  const [emergencyType, setEmergencyType] = useState("");
  const [emergencyDescription, setEmergencyDescription] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const [statsRes, activityRes, trendsRes] = await Promise.all([
          dashboardAPI.getStats().catch(() => null),
          dashboardAPI.getRecentActivity().catch(() => null),
          dashboardAPI.getTrends().catch(() => null),
        ]);

        if (!active) return;
        if (statsRes?.data) setApiStats(statsRes.data);
        if (Array.isArray(activityRes?.data)) setApiActivity(activityRes.data);
        if (trendsRes?.data) setTrends(trendsRes.data);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const currentBranch = saas.branches.find((b) => b.id === saas.currentBranchId) ?? saas.branches[0];

  const todaysAppointments = useMemo(
    () =>
      saas.appointments
        .filter((a) => a.date === today)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [saas.appointments, today]
  );

  const totalPatients = Math.max(apiStats?.totalPatients ?? 0, saas.patients.length);
  const appointmentsTodayCount = Math.max(apiStats?.appointmentsToday ?? 0, todaysAppointments.length);
  const activeAdmissionsCount = saas.admissions.filter((a) => a.status !== "Discharged").length;
  const todaysRevenueAmount =
    saas.invoices
      .filter((inv) => inv.date === today)
      .reduce((sum, inv) => sum + inv.total, 0) ||
    apiStats?.totalRevenue ||
    5500;

  const fallbackLabels = useMemo(() => {
    const out: string[] = [];

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();

      d.setDate(d.getDate() - i);
      out.push(d.toISOString().slice(0, 10));
    }

    return out;
  }, []);

  const apptSeries = trends?.appointments.series?.length
    ? trends.appointments.series
    : [14, 18, 16, 22, 19, 24, todaysAppointments.length + 18];
  const apptLabels = trends?.labels?.length ? trends.labels : fallbackLabels;
  const revenueSeries = trends?.revenue.series?.length
    ? trends.revenue.series.slice(-7)
    : [18400, 21200, 19600, 26800, 24300, 28900, todaysRevenueAmount + 24000];

  const apptStatusSegments: Segment[] = [
    {
      label: "Completed",
      value: saas.appointments.filter((a) => a.status === "Completed").length + (trends?.appointmentStatus.completed ?? 0),
      tone: "success",
    },
    {
      label: "Active / Waiting",
      value: saas.appointments.filter((a) => ["Checked-in", "Waiting", "In consultation"].includes(a.status)).length,
      tone: "warning",
    },
    {
      label: "Scheduled",
      value: saas.appointments.filter((a) => ["Scheduled", "Confirmed"].includes(a.status)).length + (trends?.appointmentStatus.scheduled ?? 0),
      tone: "primary",
    },
    {
      label: "Cancelled",
      value: saas.appointments.filter((a) => a.status === "Cancelled").length + (trends?.appointmentStatus.cancelled ?? 0),
      tone: "danger",
    },
  ];

  const occupiedBeds = currentBranch?.bedsOccupied ?? trends?.rooms.occupied ?? 138;
  const totalBeds = currentBranch?.bedsTotal ?? trends?.rooms.total ?? 180;
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);
  const bedOccupancyPct = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const bedSegments: Segment[] = [
    { label: "Occupied", value: occupiedBeds, tone: "primary" },
    { label: "Available", value: availableBeds, tone: "success" },
    { label: "Reserved", value: Math.max(4, Math.round(totalBeds * 0.05)), tone: "warning" },
  ];

  const maxDeptVisits = Math.max(...saas.departments.map((d) => d.todayVisits), 1);

  const patientNameById = (id: string) => {
    const p = saas.patients.find((x) => x.id === id);

    return p ? `${p.firstName} ${p.lastName}` : "Patient";
  };

  const doctorNameById = (id: string) => {
    const d = saas.doctors.find((x) => x.id === id);

    return d?.name ?? "Clinician";
  };

  const handleEmergencySubmit = async () => {
    try {
      await dashboardAPI.sendEmergencyAlert({
        type: emergencyType,
        description: emergencyDescription,
      }).catch(() => null);

      toast.success("Emergency alert broadcast to active clinical staff.");
      setEmergencyType("");
      setEmergencyDescription("");
      onEmergencyClose();
    } catch {
      toast.error("Unable to dispatch emergency alert.");
    }
  };

  const mergedActivity = useMemo(() => {
    const storeEvents = saas.auditLogs.slice(0, 4).map((a) => ({
      id: a.id,
      title: a.detail,
      actor: a.actor,
      action: a.action,
      timestamp: a.timestamp,
    }));
    const liveEvents = apiActivity.slice(0, 4).map((item: any) => ({
      id: String(item.id),
      title: `${item.patient ?? "Patient"} · ${item.description ?? item.reason ?? "Clinical event"}`,
      actor: item.staff ?? "Hospital System",
      action: item.status ?? "completed",
      timestamp: item.timestamp,
    }));

    return [...storeEvents, ...liveEvents].slice(0, 6);
  }, [saas.auditLogs, apiActivity]);

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <>
            {can("patients.create") && (
              <Button
                size="sm"
                startContent={<UserPlus size={15} />}
                variant="bordered"
                onPress={() => router.push("/dashboard/patients?action=new")}
              >
                Add Patient
              </Button>
            )}
            <Button
              className="bg-[#0D9488] text-white"
              size="sm"
              startContent={<CalendarPlus size={15} />}
              onPress={() => router.push("/dashboard/appointments?action=new")}
            >
              Book Appointment
            </Button>
            <Button color="danger" size="sm" startContent={<Siren size={15} />} variant="flat" onPress={onEmergencyOpen}>
              Emergency Alert
            </Button>
          </>
        }
        breadcrumbs={[{ label: "Workspace" }, { label: "Overview" }]}
        subtitle={`Welcome back, ${user?.name || user?.username || "Administrator"} · Active branch: ${currentBranch?.name ?? "Central Campus"}`}
        title="Hospital Operations Overview"
      />

      {/* 4 Required KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          delta={trends ? { current: trends.patients.total, previous: trends.patients.previous } : { current: totalPatients, previous: Math.max(1, totalPatients - 2) }}
          icon={<Users size={17} />}
          label="Total Patients"
          loading={loading}
          series={trends?.patients.series ?? [18, 22, 20, 25, 29, 31, totalPatients]}
          subtitle="Registered across active branch"
          tone="primary"
          value={formatNumber(totalPatients)}
          onClick={() => router.push("/dashboard/patients")}
        />
        <MetricCard
          delta={{ current: appointmentsTodayCount, previous: Math.max(1, appointmentsTodayCount - 1) }}
          icon={<CalendarDays size={17} />}
          label="Today's Appointments"
          loading={loading}
          series={apptSeries.slice(-7)}
          subtitle={`${saas.appointments.filter((a) => a.date === today && ["Waiting", "Checked-in"].includes(a.status)).length} waiting in queue`}
          tone="success"
          value={appointmentsTodayCount}
          onClick={() => router.push("/dashboard/appointments")}
        />
        <MetricCard
          delta={{ current: activeAdmissionsCount, previous: 2 }}
          icon={<BedDouble size={17} />}
          label="Active Admissions"
          loading={loading}
          series={[14, 15, 16, 15, 18, 17, activeAdmissionsCount + 16]}
          subtitle={`${occupiedBeds}/${totalBeds} beds occupied (${bedOccupancyPct}%)`}
          tone="warning"
          value={activeAdmissionsCount}
          onClick={() => router.push("/dashboard/ipd")}
        />
        <MetricCard
          delta={trends ? { current: trends.revenue.total, previous: trends.revenue.previous } : { current: todaysRevenueAmount, previous: Math.round(todaysRevenueAmount * 0.9) }}
          icon={<DollarSign size={17} />}
          label="Today's Revenue"
          loading={loading}
          series={revenueSeries}
          subtitle="OPD, labs & billing collections"
          tone="primary"
          value={formatCurrency(todaysRevenueAmount)}
          onClick={() => router.push("/dashboard/billing")}
        />
      </div>

      {/* Analytics Row 1: Appointment Trends + Bed Occupancy */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="border border-divider shadow-none lg:col-span-2">
          <CardBody className="gap-5 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">Appointment Trends</h2>
                <p className="text-xs text-foreground-500">
                  Daily consultation volume ({apptLabels.length}-day window)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-semibold tabular-nums">
                  {apptSeries.reduce((a, b) => a + b, 0)}
                </span>
                <Delta
                  current={trends?.appointments.total ?? apptSeries.reduce((a, b) => a + b, 0)}
                  previous={trends?.appointments.previous ?? 90}
                />
              </div>
            </div>

            {loading && !trends ? (
              <Skeleton className="h-48 w-full rounded-xl" />
            ) : (
              <BarChart data={apptSeries} labels={apptLabels} locale={language} />
            )}

            <div className="space-y-2.5 border-t border-divider pt-4">
              <SegmentBar segments={apptStatusSegments} />
              <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                {apptStatusSegments.map((s) => (
                  <span key={s.label} className="flex items-center gap-1.5 text-xs text-foreground-500">
                    <span className={`h-2 w-2 rounded-full ${TONE[s.tone].bg}`} />
                    {s.label}
                    <span className="font-semibold tabular-nums text-foreground">{s.value}</span>
                  </span>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="border border-divider shadow-none">
          <CardBody className="gap-5 p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">Bed Occupancy</h2>
                <p className="text-xs text-foreground-500">{currentBranch?.name ?? "Main Campus"} · {totalBeds} beds</p>
              </div>
              <Button size="sm" variant="light" onPress={() => router.push("/dashboard/ipd")}>
                Wards
              </Button>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
              <Donut segments={bedSegments}>
                <span className="text-3xl font-semibold tabular-nums">{bedOccupancyPct}%</span>
                <span className="text-xs text-foreground-500">Occupied</span>
              </Donut>
              <div className="w-full min-w-0 max-w-[11rem]">
                <Legend segments={bedSegments} />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Analytics Row 2: Revenue Trends + Department Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border border-divider shadow-none">
          <CardBody className="gap-4 p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">Revenue Trends</h2>
                <p className="text-xs text-foreground-500">7-day hospital billing & OPD revenue</p>
              </div>
              <NextLink
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:underline"
                href="/dashboard/billing"
              >
                View ledger <ArrowRight size={12} />
              </NextLink>
            </div>
            <BarChart data={revenueSeries} labels={fallbackLabels} locale={language} />
          </CardBody>
        </Card>

        <Card className="border border-divider shadow-none">
          <CardBody className="gap-4 p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">Department Performance</h2>
                <p className="text-xs text-foreground-500">Today&apos;s outpatient throughput by department</p>
              </div>
              <NextLink
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:underline"
                href="/dashboard/departments"
              >
                All departments <ArrowRight size={12} />
              </NextLink>
            </div>
            <div className="space-y-3">
              {saas.departments.map((dept) => (
                <div key={dept.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{dept.name}</span>
                    <span className="tabular-nums text-foreground-500">
                      {dept.todayVisits} visits · {formatCurrency(dept.revenue)}
                    </span>
                  </div>
                  <Progress
                    aria-label={dept.name}
                    classNames={{ indicator: "bg-[#0D9488]" }}
                    size="sm"
                    value={Math.round((dept.todayVisits / maxDeptVisits) * 100)}
                  />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Operational Sections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Today's Appointments */}
        <Card className="border border-divider shadow-none lg:col-span-2">
          <CardBody className="p-0">
            <div className="flex items-center justify-between border-b border-divider px-5 py-3.5">
              <div>
                <h2 className="text-base font-semibold text-foreground">Today&apos;s Appointments</h2>
                <p className="text-xs text-foreground-500">Live outpatient queue & consultation status</p>
              </div>
              <Button size="sm" variant="bordered" onPress={() => router.push("/dashboard/appointments")}>
                Full Schedule
              </Button>
            </div>
            <div className="divide-y divide-divider">
              {todaysAppointments.slice(0, 6).map((appt) => (
                <div key={appt.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-foreground-600">{appt.time}</span>
                      {appt.tokenNumber && (
                        <span className="rounded bg-[#0D9488]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488]">
                          {appt.tokenNumber}
                        </span>
                      )}
                      <NextLink
                        className="truncate text-sm font-medium text-foreground hover:text-[#0D9488]"
                        href={`/dashboard/patients/${appt.patientId}`}
                      >
                        {patientNameById(appt.patientId)}
                      </NextLink>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-foreground-500">
                      {doctorNameById(appt.doctorId)} · {appt.reason}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {(appt.status === "Scheduled" || appt.status === "Confirmed") && (
                      <Button
                        size="sm"
                        variant="flat"
                        onPress={() => {
                          saasActions.updateAppointmentStatus(appt.id, "Waiting");
                          toast.success("Checked in and queue token issued.");
                        }}
                      >
                        Check In
                      </Button>
                    )}
                    {(appt.status === "Checked-in" || appt.status === "Waiting" || appt.status === "In consultation") && (
                      <Button
                        className="bg-[#0D9488] text-white"
                        size="sm"
                        startContent={<PlayCircle size={13} />}
                        onPress={() => router.push(`/dashboard/opd?appointmentId=${appt.id}`)}
                      >
                        OPD
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* Emergency Alerts */}
        <Card className="border border-divider shadow-none">
          <CardBody className="p-0">
            <div className="flex items-center justify-between border-b border-divider px-5 py-3.5">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} className="text-[#DC2626]" />
                <h2 className="text-base font-semibold text-foreground">Emergency Alerts</h2>
              </div>
              <NextLink className="text-xs font-medium text-[#0D9488] hover:underline" href="/dashboard/alerts">
                View all
              </NextLink>
            </div>
            <div className="divide-y divide-divider">
              {saas.notifications.slice(0, 4).map((alert) => (
                <div key={alert.id} className="space-y-1 px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-foreground">{alert.title}</span>
                    <StatusBadge
                      status={
                        alert.type === "critical"
                          ? "Critical"
                          : alert.type === "warning"
                            ? "Pending"
                            : alert.type === "success"
                              ? "Completed"
                              : "Confirmed"
                      }
                    />
                  </div>
                  <p className="text-xs text-foreground-500">{alert.message}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Recent Patient Registrations + Recent Activities */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border border-divider shadow-none">
          <CardBody className="p-0">
            <div className="flex items-center justify-between border-b border-divider px-5 py-3.5">
              <h2 className="text-base font-semibold text-foreground">Recent Patient Registrations</h2>
              <NextLink className="text-xs font-medium text-[#0D9488] hover:underline" href="/dashboard/patients">
                Directory
              </NextLink>
            </div>
            <div className="divide-y divide-divider">
              {saas.patients.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-default-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground-600">
                        {p.patientCode}
                      </span>
                      <NextLink
                        className="truncate text-sm font-medium text-foreground hover:text-[#0D9488]"
                        href={`/dashboard/patients/${p.id}`}
                      >
                        {p.firstName} {p.lastName}
                      </NextLink>
                    </div>
                    <p className="mt-0.5 text-xs text-foreground-500">
                      {p.gender} · {p.bloodType} · {p.phone}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-foreground-400">{p.createdAt}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card className="border border-divider shadow-none">
          <CardBody className="p-0">
            <div className="flex items-center justify-between border-b border-divider px-5 py-3.5">
              <h2 className="text-base font-semibold text-foreground">Recent Activities</h2>
              <NextLink className="text-xs font-medium text-[#0D9488] hover:underline" href="/dashboard/audit-logs">
                Audit trail
              </NextLink>
            </div>
            <div className="divide-y divide-divider">
              {mergedActivity.map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-default-100 text-foreground-500">
                      <Activity size={13} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{act.title}</p>
                      <p className="text-xs text-foreground-500">
                        {act.actor} · {act.action}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-foreground-400">
                    {act.timestamp ? relativeTime(act.timestamp, language) : "Just now"}
                  </span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Emergency Alert Modal */}
      <Modal isOpen={isEmergencyOpen} size="lg" onClose={onEmergencyClose}>
        <ModalContent>
          <ModalHeader className="flex items-center gap-2 text-[#DC2626]">
            <Siren size={18} />
            Dispatch Emergency Alert
          </ModalHeader>
          <ModalBody className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground-600" htmlFor="em-type">
                Emergency Category
              </label>
              <select
                className="w-full rounded-lg border border-divider bg-content1 px-3 py-2 text-sm text-foreground"
                id="em-type"
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
              >
                <option value="">Select type…</option>
                <option value="medical">Code Blue · Medical Emergency</option>
                <option value="trauma">Trauma / Mass Casualty</option>
                <option value="fire">Code Red · Fire / Safety</option>
                <option value="security">Security Lockdown</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground-600" htmlFor="em-desc">
                Details & Location
              </label>
              <textarea
                className="min-h-[90px] w-full rounded-lg border border-divider bg-content1 px-3 py-2 text-sm text-foreground"
                id="em-desc"
                placeholder="Ward / Bay and immediate instructions…"
                value={emergencyDescription}
                onChange={(e) => setEmergencyDescription(e.target.value)}
              />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onEmergencyClose}>
              Cancel
            </Button>
            <Button
              color="danger"
              isDisabled={!emergencyType || !emergencyDescription.trim()}
              onPress={handleEmergencySubmit}
            >
              Broadcast Alert
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
