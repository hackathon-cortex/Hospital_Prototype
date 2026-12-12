"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Tabs,
  Textarea,
  useDisclosure,
} from "@heroui/react";
import {
  Calendar as CalendarIcon,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  Stethoscope,
  Ticket,
  Users,
  XCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

import {
  EmptyState,
  FilterDropdown,
  MetricCard,
  PageHeader,
  SearchInput,
  StatusBadge,
} from "@/components/ui";
import {
  type AppointmentStatus,
  type AppointmentType,
  type DemoAppointment,
  saasActions,
  useSaasStore,
} from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];

const APPOINTMENT_TYPES: AppointmentType[] = [
  "OPD Consultation",
  "Follow-up",
  "Routine Checkup",
  "Emergency",
];

const ALL_STATUSES: AppointmentStatus[] = [
  "Scheduled",
  "Confirmed",
  "Checked-in",
  "Waiting",
  "In consultation",
  "Completed",
  "Cancelled",
];

function AppointmentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const store = useSaasStore();
  const bookModal = useDisclosure();
  const reschedModal = useDisclosure();
  const cancelModal = useDisclosure();

  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [doctorFilter, setDoctorFilter] = useState("ALL");

  const [calendarMode, setCalendarMode] = useState<"day" | "week" | "month">("day");
  const [cursorDate, setCursorDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [selectedAppt, setSelectedAppt] = useState<DemoAppointment | null>(null);
  const [reschedForm, setReschedForm] = useState({ date: "", time: "10:00" });

  const [bookForm, setBookForm] = useState({
    patientId: "",
    departmentId: "",
    doctorId: "",
    date: todayIso,
    time: "10:00",
    appointmentType: "OPD Consultation" as AppointmentType,
    reason: "",
    notes: "",
    checkInNow: false,
  });

  useEffect(() => {
    const prePatient = searchParams.get("patientId");
    const preDoctor = searchParams.get("doctorId");

    if (prePatient || preDoctor) {
      const matchedDoc = store.doctors.find((d) => d.id === preDoctor);

      setBookForm((f) => ({
        ...f,
        patientId: prePatient || f.patientId || store.patients[0]?.id || "",
        doctorId: preDoctor || f.doctorId || store.doctors[0]?.id || "",
        departmentId: matchedDoc?.departmentId || f.departmentId || store.departments[0]?.id || "",
      }));
      bookModal.onOpen();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();

    return store.appointments
      .filter((a) => {
        const pat = store.patients.find((p) => p.id === a.patientId);
        const doc = store.doctors.find((d) => d.id === a.doctorId);
        const patName = pat ? `${pat.firstName} ${pat.lastName} ${pat.patientCode}`.toLowerCase() : "";
        const docName = doc ? doc.name.toLowerCase() : "";
        const matchesQ =
          !q ||
          patName.includes(q) ||
          docName.includes(q) ||
          (a.tokenNumber || "").toLowerCase().includes(q) ||
          a.reason.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "ALL" || a.status === statusFilter;
        const matchesDoc = doctorFilter === "ALL" || a.doctorId === doctorFilter;

        return matchesQ && matchesStatus && matchesDoc;
      })
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  }, [store.appointments, store.patients, store.doctors, search, statusFilter, doctorFilter]);

  const waitingQueue = useMemo(
    () =>
      store.appointments
        .filter((a) => a.status === "Checked-in" || a.status === "Waiting" || a.status === "In consultation")
        .sort((a, b) => {
          const rank = (s: AppointmentStatus) =>
            s === "In consultation" ? 0 : s === "Waiting" ? 1 : 2;

          return rank(a.status) - rank(b.status) || a.time.localeCompare(b.time);
        }),
    [store.appointments]
  );

  const stats = useMemo(() => {
    const todays = store.appointments.filter((a) => a.date === todayIso);

    return {
      todayTotal: todays.length,
      waiting: todays.filter((a) => a.status === "Waiting" || a.status === "Checked-in").length,
      inConsult: todays.filter((a) => a.status === "In consultation").length,
      completed: todays.filter((a) => a.status === "Completed").length,
    };
  }, [store.appointments, todayIso]);

  const bookedSlotsForSelectedDoc = useMemo(() => {
    return new Set(
      store.appointments
        .filter(
          (a) =>
            a.doctorId === bookForm.doctorId &&
            a.date === bookForm.date &&
            a.status !== "Cancelled"
        )
        .map((a) => a.time)
    );
  }, [store.appointments, bookForm.doctorId, bookForm.date]);

  const doctorsForDepartment = useMemo(() => {
    if (!bookForm.departmentId) return store.doctors;
    const matched = store.doctors.filter((d) => d.departmentId === bookForm.departmentId);

    return matched.length > 0 ? matched : store.doctors;
  }, [store.doctors, bookForm.departmentId]);

  const openBookModal = (presetDate?: string, presetTime?: string) => {
    const defaultDept = store.departments[0]?.id || "";
    const defaultDoc =
      store.doctors.find((d) => d.departmentId === defaultDept)?.id || store.doctors[0]?.id || "";

    setBookForm({
      patientId: store.patients[0]?.id || "",
      departmentId: defaultDept,
      doctorId: defaultDoc,
      date: presetDate || todayIso,
      time: presetTime || "10:00",
      appointmentType: "OPD Consultation",
      reason: "",
      notes: "",
      checkInNow: false,
    });
    bookModal.onOpen();
  };

  const handleBookSubmit = () => {
    if (!bookForm.patientId || !bookForm.doctorId || !bookForm.date || !bookForm.time) {
      toast.error("Select patient, doctor, date, and time slot.");

      return;
    }
    if (!bookForm.reason.trim()) {
      toast.error("Please provide a brief reason for visit.");

      return;
    }
    if (bookedSlotsForSelectedDoc.has(bookForm.time)) {
      toast.error("Selected slot is already booked for this doctor.");

      return;
    }

    const created = saasActions.bookAppointment({
      patientId: bookForm.patientId,
      doctorId: bookForm.doctorId,
      departmentId: bookForm.departmentId || store.departments[0]?.id || "dept-gen",
      date: bookForm.date,
      time: bookForm.time,
      appointmentType: bookForm.appointmentType,
      reason: bookForm.reason.trim(),
      notes: bookForm.notes.trim(),
      checkInNow: bookForm.checkInNow,
    });

    toast.success(
      created.tokenNumber
        ? `Booked & checked in (${created.tokenNumber}).`
        : `Appointment scheduled for ${formatDate(created.date)} at ${created.time}.`
    );
    bookModal.onClose();
  };

  const handleStartConsultation = (appointmentId: string) => {
    const con = saasActions.startOpdConsultation(appointmentId);

    if (con) {
      toast.success(`OPD Consultation started (${con.tokenNumber || "Ready"}).`);
      router.push(`/dashboard/opd?consultationId=${con.id}`);
    }
  };

  const shiftCursor = (deltaDays: number) => {
    const d = new Date(cursorDate);

    d.setDate(d.getDate() + deltaDays);
    setCursorDate(d.toISOString().slice(0, 10));
  };

  // Week days around cursorDate
  const weekDays = useMemo(() => {
    const base = new Date(cursorDate);
    const day = base.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);

    monday.setDate(base.getDate() + diffToMon);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);

      d.setDate(monday.getDate() + i);

      return d.toISOString().slice(0, 10);
    });
  }, [cursorDate]);

  // Month grid cells
  const monthCells = useMemo(() => {
    const d = new Date(cursorDate);
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const padStart = (firstDay.getDay() + 6) % 7; // Mon = 0
    const cells: Array<{ iso: string | null; label: string }> = [];

    for (let i = 0; i < padStart; i++) cells.push({ iso: null, label: "" });
    for (let dayNum = 1; dayNum <= lastDay.getDate(); dayNum++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

      cells.push({ iso, label: String(dayNum) });
    }

    return { cells, title: firstDay.toLocaleDateString("en-US", { month: "long", year: "numeric" }) };
  }, [cursorDate]);

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            color="primary"
            size="sm"
            startContent={<CalendarPlus className="h-4 w-4" />}
            onPress={() => openBookModal()}
          >
            Book Appointment
          </Button>
        }
        badge={`${waitingQueue.length} in active queue`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Appointment Management" },
        ]}
        subtitle="Schedule outpatient slots, manage Day/Week/Month calendars, generate queue tokens, and hand off directly to OPD."
        title="Appointment Management"
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={<CalendarIcon size={16} />}
          label="Today's Appointments"
          subtitle={formatDate(todayIso)}
          tone="primary"
          value={stats.todayTotal}
        />
        <MetricCard
          icon={<Ticket size={16} />}
          label="Waiting Queue"
          subtitle="Checked-in with tokens"
          tone="warning"
          value={stats.waiting}
        />
        <MetricCard
          icon={<Stethoscope size={16} />}
          label="In Consultation"
          subtitle="Active OPD rooms"
          tone="default"
          value={stats.inConsult}
        />
        <MetricCard
          icon={<CheckCircle2 size={16} />}
          label="Completed Today"
          subtitle="Signed-off encounters"
          tone="success"
          value={stats.completed}
        />
      </div>

      <Tabs aria-label="Appointment views" color="primary" variant="underlined">
        <Tab key="list" title={`All Appointments (${filteredAppointments.length})`}>
          <div className="mt-4 space-y-4">
            <Card className="border border-default-200 shadow-none">
              <CardBody className="flex flex-wrap items-center gap-3 p-4">
                <SearchInput
                  className="w-full sm:w-80"
                  placeholder="Search patient, doctor, token (TKN-...), or reason..."
                  value={search}
                  onValueChange={setSearch}
                />
                <FilterDropdown
                  label="Status"
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    ...ALL_STATUSES.map((s) => ({ value: s, label: s })),
                  ]}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
                <FilterDropdown
                  label="Doctor"
                  options={[
                    { value: "ALL", label: "All Doctors" },
                    ...store.doctors.map((d) => ({ value: d.id, label: d.name })),
                  ]}
                  value={doctorFilter}
                  onChange={setDoctorFilter}
                />
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardBody className="p-0">
                {filteredAppointments.length === 0 ? (
                  <EmptyState
                    action={
                      <Button color="primary" size="sm" onPress={() => openBookModal()}>
                        Book Appointment
                      </Button>
                    }
                    description="No appointments matched your filters."
                    icon={<CalendarIcon size={20} />}
                    title="No appointments found"
                  />
                ) : (
                  <Table aria-label="Appointments list" removeWrapper>
                    <TableHeader>
                      <TableColumn>DATE / TIME</TableColumn>
                      <TableColumn>PATIENT</TableColumn>
                      <TableColumn>DOCTOR & DEPT</TableColumn>
                      <TableColumn>TYPE / REASON</TableColumn>
                      <TableColumn>TOKEN</TableColumn>
                      <TableColumn>STATUS</TableColumn>
                      <TableColumn align="end">ACTIONS</TableColumn>
                    </TableHeader>
                    <TableBody>
                      {filteredAppointments.map((a) => {
                        const pat = store.patients.find((p) => p.id === a.patientId);
                        const doc = store.doctors.find((d) => d.id === a.doctorId);

                        return (
                          <TableRow key={a.id}>
                            <TableCell>
                              <p className="text-sm font-semibold text-foreground">{formatDate(a.date)}</p>
                              <p className="text-xs text-default-500">{a.time}</p>
                            </TableCell>
                            <TableCell>
                              <button
                                className="text-left hover:underline"
                                type="button"
                                onClick={() => router.push(`/dashboard/patients/${a.patientId}`)}
                              >
                                <p className="text-sm font-semibold text-foreground">
                                  {pat ? `${pat.firstName} ${pat.lastName}` : a.patientId}
                                </p>
                                <p className="font-mono text-[11px] text-default-400">
                                  {pat?.patientCode}
                                </p>
                              </button>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm text-foreground">{doc?.name ?? a.doctorId}</p>
                              <p className="text-xs text-default-500">{doc?.departmentName}</p>
                            </TableCell>
                            <TableCell>
                              <p className="text-xs font-medium text-foreground">{a.appointmentType}</p>
                              <p className="max-w-[200px] truncate text-xs text-default-500">{a.reason}</p>
                            </TableCell>
                            <TableCell>
                              {a.tokenNumber ? (
                                <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                                  {a.tokenNumber}
                                </span>
                              ) : (
                                <span className="text-xs text-default-400">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={a.status} />
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center justify-end gap-1">
                                {(a.status === "Scheduled" || a.status === "Confirmed") && (
                                  <Button
                                    color="warning"
                                    size="sm"
                                    variant="flat"
                                    onPress={() => {
                                      saasActions.updateAppointmentStatus(a.id, "Waiting");
                                      toast.success("Patient checked in and added to waiting queue.");
                                    }}
                                  >
                                    Check In
                                  </Button>
                                )}
                                {a.status !== "Completed" && a.status !== "Cancelled" && (
                                  <Button
                                    color="primary"
                                    size="sm"
                                    startContent={<Play className="h-3 w-3" />}
                                    variant="flat"
                                    onPress={() => handleStartConsultation(a.id)}
                                  >
                                    OPD
                                  </Button>
                                )}
                                {a.status !== "Completed" && a.status !== "Cancelled" && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="light"
                                      onPress={() => {
                                        setSelectedAppt(a);
                                        setReschedForm({ date: a.date, time: a.time });
                                        reschedModal.onOpen();
                                      }}
                                    >
                                      Reschedule
                                    </Button>
                                    <Button
                                      color="danger"
                                      isIconOnly
                                      size="sm"
                                      variant="light"
                                      onPress={() => {
                                        setSelectedAppt(a);
                                        cancelModal.onOpen();
                                      }}
                                    >
                                      <XCircle className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </div>
        </Tab>

        <Tab key="calendar" title="Calendar (Day / Week / Month)">
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-default-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Button
                  isIconOnly
                  size="sm"
                  variant="bordered"
                  onPress={() => shiftCursor(calendarMode === "day" ? -1 : calendarMode === "week" ? -7 : -30)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="min-w-[160px] text-center text-sm font-semibold">
                  {calendarMode === "month"
                    ? monthCells.title
                    : calendarMode === "week"
                      ? `${formatDate(weekDays[0])} — ${formatDate(weekDays[6])}`
                      : formatDate(cursorDate)}
                </span>
                <Button
                  isIconOnly
                  size="sm"
                  variant="bordered"
                  onPress={() => shiftCursor(calendarMode === "day" ? 1 : calendarMode === "week" ? 7 : 30)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="light" onPress={() => setCursorDate(todayIso)}>
                  Today
                </Button>
              </div>

              <div className="flex rounded-lg border border-default-200 p-0.5">
                {(["day", "week", "month"] as const).map((mode) => (
                  <Button
                    key={mode}
                    className="capitalize"
                    color={calendarMode === mode ? "primary" : "default"}
                    size="sm"
                    variant={calendarMode === mode ? "flat" : "light"}
                    onPress={() => setCalendarMode(mode)}
                  >
                    {mode}
                  </Button>
                ))}
              </div>
            </CardHeader>

            <CardBody className="p-5">
              {calendarMode === "day" && (
                <div className="space-y-2">
                  {TIME_SLOTS.map((slot) => {
                    const slotAppts = store.appointments.filter(
                      (a) => a.date === cursorDate && a.time === slot
                    );

                    return (
                      <div
                        key={slot}
                        className="flex flex-col gap-2 rounded-lg border border-default-200 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex w-24 items-center gap-1.5 text-xs font-semibold text-default-500">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{slot}</span>
                        </div>
                        <div className="flex flex-1 flex-wrap gap-2">
                          {slotAppts.length === 0 ? (
                            <button
                              className="text-xs text-default-400 hover:text-primary"
                              type="button"
                              onClick={() => openBookModal(cursorDate, slot)}
                            >
                              + Open slot — click to book
                            </button>
                          ) : (
                            slotAppts.map((a) => {
                              const pat = store.patients.find((p) => p.id === a.patientId);
                              const doc = store.doctors.find((d) => d.id === a.doctorId);

                              return (
                                <div
                                  key={a.id}
                                  className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5"
                                >
                                  <div>
                                    <p className="text-xs font-semibold text-foreground">
                                      {pat ? `${pat.firstName} ${pat.lastName}` : a.patientId}{" "}
                                      {a.tokenNumber && `(${a.tokenNumber})`}
                                    </p>
                                    <p className="text-[11px] text-default-500">
                                      {doc?.name} · {a.reason}
                                    </p>
                                  </div>
                                  <StatusBadge status={a.status} />
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {calendarMode === "week" && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
                  {weekDays.map((iso) => {
                    const dayAppts = store.appointments
                      .filter((a) => a.date === iso)
                      .sort((a, b) => a.time.localeCompare(b.time));
                    const isToday = iso === todayIso;

                    return (
                      <div
                        key={iso}
                        className={`min-h-[220px] rounded-lg border p-2.5 ${
                          isToday ? "border-primary bg-primary/5" : "border-default-200"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-default-100 pb-1.5">
                          <span className="text-xs font-semibold">{formatDate(iso)}</span>
                          <button
                            className="text-xs font-bold text-primary"
                            type="button"
                            onClick={() => openBookModal(iso)}
                          >
                            +
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {dayAppts.length === 0 ? (
                            <p className="text-[11px] text-default-400">No bookings</p>
                          ) : (
                            dayAppts.map((a) => {
                              const pat = store.patients.find((p) => p.id === a.patientId);

                              return (
                                <div
                                  key={a.id}
                                  className="rounded border border-default-200 bg-background p-1.5 text-[11px]"
                                >
                                  <p className="font-semibold text-foreground">
                                    {a.time} · {pat?.firstName ?? "Patient"}
                                  </p>
                                  <p className="truncate text-default-500">{a.appointmentType}</p>
                                  <div className="mt-1">
                                    <StatusBadge status={a.status} />
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {calendarMode === "month" && (
                <div>
                  <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-default-500">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {monthCells.cells.map((cell, idx) => {
                      if (!cell.iso) {
                        return <div key={`empty-${idx}`} className="h-24 rounded-lg bg-default-50/40" />;
                      }
                      const dayAppts = store.appointments.filter((a) => a.date === cell.iso);
                      const isToday = cell.iso === todayIso;

                      return (
                        <button
                          key={cell.iso}
                          className={`flex h-24 flex-col items-start justify-between rounded-lg border p-2 text-left transition-colors hover:border-primary ${
                            isToday ? "border-primary bg-primary/5" : "border-default-200"
                          }`}
                          type="button"
                          onClick={() => {
                            setCursorDate(cell.iso!);
                            setCalendarMode("day");
                          }}
                        >
                          <span className="text-xs font-semibold text-foreground">{cell.label}</span>
                          {dayAppts.length > 0 && (
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                              {dayAppts.length} appt{dayAppts.length > 1 ? "s" : ""}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="queue" title={`Waiting Queue & Tokens (${waitingQueue.length})`}>
          <div className="mt-4">
            {waitingQueue.length === 0 ? (
              <EmptyState
                action={
                  <Button color="primary" size="sm" onPress={() => openBookModal()}>
                    Book Walk-in & Check In
                  </Button>
                }
                description="Check in scheduled appointments to generate OPD queue tokens."
                icon={<Users size={20} />}
                title="Waiting queue is currently clear"
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {waitingQueue.map((a) => {
                  const pat = store.patients.find((p) => p.id === a.patientId);
                  const doc = store.doctors.find((d) => d.id === a.doctorId);

                  return (
                    <Card key={a.id} className="border border-default-200 shadow-none">
                      <CardBody className="space-y-4 p-5">
                        <div className="flex items-start justify-between">
                          <div className="rounded-lg bg-primary/10 px-3 py-1.5 text-center">
                            <span className="block text-[10px] font-semibold uppercase text-primary/70">
                              TOKEN
                            </span>
                            <span className="font-mono text-lg font-bold text-primary">
                              {a.tokenNumber || "TKN"}
                            </span>
                          </div>
                          <StatusBadge status={a.status} />
                        </div>

                        <div>
                          <p className="text-base font-semibold text-foreground">
                            {pat ? `${pat.firstName} ${pat.lastName}` : a.patientId}
                          </p>
                          <p className="text-xs text-default-500">
                            {pat?.patientCode} · {a.appointmentType} · Slot {a.time}
                          </p>
                          <p className="mt-1 text-xs text-default-600">{a.reason}</p>
                        </div>

                        <div className="rounded-lg bg-default-50 p-2.5 text-xs">
                          <span className="font-semibold text-foreground">{doc?.name}</span>
                          <span className="text-default-500"> · {doc?.room} ({doc?.departmentName})</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          {a.status === "Checked-in" && (
                            <Button
                              size="sm"
                              variant="flat"
                              onPress={() => saasActions.updateAppointmentStatus(a.id, "Waiting")}
                            >
                              Move to Waiting
                            </Button>
                          )}
                          <Button
                            className="flex-1"
                            color="primary"
                            size="sm"
                            startContent={<Stethoscope className="h-3.5 w-3.5" />}
                            onPress={() => handleStartConsultation(a.id)}
                          >
                            {a.status === "In consultation" ? "Resume OPD" : "Start Consultation"}
                          </Button>
                        </div>
                      </CardBody>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </Tab>
      </Tabs>

      {/* Book Appointment Modal */}
      <Modal isOpen={bookModal.isOpen} scrollBehavior="inside" size="xl" onClose={bookModal.onClose}>
        <ModalContent>
          <ModalHeader>Book Outpatient Appointment</ModalHeader>
          <ModalBody className="space-y-3">
            <Select
              isRequired
              label="Select Patient"
              selectedKeys={bookForm.patientId ? [bookForm.patientId] : []}
              onSelectionChange={(keys) => {
                const val = String(Array.from(keys)[0] || "");

                if (val) setBookForm((f) => ({ ...f, patientId: val }));
              }}
            >
              {store.patients.map((p) => (
                <SelectItem key={p.id}>
                  {`${p.patientCode} — ${p.firstName} ${p.lastName} (${p.phone})`}
                </SelectItem>
              ))}
            </Select>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Department"
                selectedKeys={bookForm.departmentId ? [bookForm.departmentId] : []}
                onSelectionChange={(keys) => {
                  const deptId = String(Array.from(keys)[0] || "");
                  const docInDept = store.doctors.find((d) => d.departmentId === deptId);

                  setBookForm((f) => ({
                    ...f,
                    departmentId: deptId,
                    doctorId: docInDept?.id || f.doctorId,
                  }));
                }}
              >
                {store.departments.map((d) => (
                  <SelectItem key={d.id}>{d.name}</SelectItem>
                ))}
              </Select>

              <Select
                isRequired
                label="Attending Doctor"
                selectedKeys={bookForm.doctorId ? [bookForm.doctorId] : []}
                onSelectionChange={(keys) => {
                  const val = String(Array.from(keys)[0] || "");

                  if (val) setBookForm((f) => ({ ...f, doctorId: val }));
                }}
              >
                {doctorsForDepartment.map((d) => (
                  <SelectItem key={d.id}>{`${d.name} (${d.speciality})`}</SelectItem>
                ))}
              </Select>

              <Input
                isRequired
                label="Appointment Date"
                type="date"
                value={bookForm.date}
                onValueChange={(v) => setBookForm((f) => ({ ...f, date: v }))}
              />

              <Select
                isRequired
                label="Available Time Slot"
                selectedKeys={[bookForm.time]}
                onSelectionChange={(keys) => {
                  const val = String(Array.from(keys)[0] || "10:00");

                  setBookForm((f) => ({ ...f, time: val }));
                }}
              >
                {TIME_SLOTS.map((slot) => {
                  const taken = bookedSlotsForSelectedDoc.has(slot);

                  return (
                    <SelectItem key={slot} isDisabled={taken}>
                      {taken ? `${slot} (Booked)` : slot}
                    </SelectItem>
                  );
                })}
              </Select>
            </div>

            <Select
              label="Appointment Type"
              selectedKeys={[bookForm.appointmentType]}
              onSelectionChange={(keys) => {
                const val = Array.from(keys)[0] as AppointmentType;

                if (val) setBookForm((f) => ({ ...f, appointmentType: val }));
              }}
            >
              {APPOINTMENT_TYPES.map((t) => (
                <SelectItem key={t}>{t}</SelectItem>
              ))}
            </Select>

            <Input
              isRequired
              label="Reason for Visit"
              placeholder="e.g. Follow-up blood pressure check"
              value={bookForm.reason}
              onValueChange={(v) => setBookForm((f) => ({ ...f, reason: v }))}
            />

            <Textarea
              label="Triage / Reception Notes (Optional)"
              minRows={2}
              value={bookForm.notes}
              onValueChange={(v) => setBookForm((f) => ({ ...f, notes: v }))}
            />

            <Checkbox
              isSelected={bookForm.checkInNow}
              size="sm"
              onValueChange={(v) => setBookForm((f) => ({ ...f, checkInNow: v }))}
            >
              Check in immediately and issue OPD queue token (Walk-in mode)
            </Checkbox>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={bookModal.onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleBookSubmit}>
              Confirm Booking
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Reschedule Modal */}
      <Modal isOpen={reschedModal.isOpen} onClose={reschedModal.onClose}>
        <ModalContent>
          <ModalHeader className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            <span>Reschedule Appointment</span>
          </ModalHeader>
          <ModalBody className="space-y-3">
            <Input
              label="New Date"
              type="date"
              value={reschedForm.date}
              onValueChange={(v) => setReschedForm((r) => ({ ...r, date: v }))}
            />
            <Select
              label="New Time Slot"
              selectedKeys={[reschedForm.time]}
              onSelectionChange={(keys) => {
                const val = String(Array.from(keys)[0] || "10:00");

                setReschedForm((r) => ({ ...r, time: val }));
              }}
            >
              {TIME_SLOTS.map((s) => (
                <SelectItem key={s}>{s}</SelectItem>
              ))}
            </Select>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={reschedModal.onClose}>
              Cancel
            </Button>
            <Button
              color="primary"
              onPress={() => {
                if (selectedAppt && reschedForm.date) {
                  saasActions.rescheduleAppointment(selectedAppt.id, reschedForm.date, reschedForm.time);
                  toast.success("Appointment rescheduled.");
                  reschedModal.onClose();
                }
              }}
            >
              Save New Slot
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal isOpen={cancelModal.isOpen} onClose={cancelModal.onClose}>
        <ModalContent>
          <ModalHeader>Cancel Appointment?</ModalHeader>
          <ModalBody>
            <p className="text-sm text-default-600">
              Are you sure you want to cancel this scheduled visit? The slot will reopen for other patients.
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={cancelModal.onClose}>
              Keep Appointment
            </Button>
            <Button
              color="danger"
              onPress={() => {
                if (selectedAppt) {
                  saasActions.updateAppointmentStatus(selectedAppt.id, "Cancelled");
                  toast.success("Appointment cancelled.");
                  cancelModal.onClose();
                }
              }}
            >
              Confirm Cancellation
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

export default function AppointmentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-default-500">Loading appointments...</div>}>
      <AppointmentsContent />
    </Suspense>
  );
}
