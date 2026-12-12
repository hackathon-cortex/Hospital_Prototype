"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Select,
  SelectItem,
  Switch,
  Tab,
  Tabs,
} from "@heroui/react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Mail,
  MapPin,
  Phone,
  Save,
  Stethoscope,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import {
  type DoctorAvailability,
  type DoctorScheduleSlot,
  saasActions,
  useSaasStore,
} from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

const AVAILABILITY_OPTIONS: DoctorAvailability[] = [
  "Available",
  "In Consultation",
  "On Break",
  "Off Duty",
];

export default function DoctorProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const store = useSaasStore();

  const doctor = useMemo(
    () => store.doctors.find((d) => d.id === params?.id),
    [store.doctors, params?.id]
  );

  const [scheduleDraft, setScheduleDraft] = useState<DoctorScheduleSlot[]>([]);
  const [timingsDraft, setTimingsDraft] = useState("");

  useEffect(() => {
    if (doctor) {
      setScheduleDraft(doctor.schedule);
      setTimingsDraft(doctor.timings);
    }
  }, [doctor]);

  const appointments = useMemo(
    () =>
      store.appointments
        .filter((a) => a.doctorId === doctor?.id)
        .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)),
    [store.appointments, doctor?.id]
  );

  const consultations = useMemo(
    () =>
      store.consultations
        .filter((c) => c.doctorId === doctor?.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.consultations, doctor?.id]
  );

  if (!doctor) {
    return (
      <div className="space-y-6">
        <PageHeader
          actions={
            <Button
              size="sm"
              startContent={<ArrowLeft className="h-4 w-4" />}
              variant="bordered"
              onPress={() => router.push("/dashboard/doctors")}
            >
              Doctor Directory
            </Button>
          }
          title="Doctor Not Found"
        />
        <EmptyState
          action={
            <Button color="primary" size="sm" onPress={() => router.push("/dashboard/doctors")}>
              Back to Doctors
            </Button>
          }
          description="The requested doctor profile could not be found."
          icon={<Stethoscope size={20} />}
          title="Physician profile unavailable"
        />
      </div>
    );
  }

  const handleSaveSchedule = () => {
    saasActions.updateDoctorSchedule(doctor.id, scheduleDraft, timingsDraft);
    toast.success(`Saved weekly schedule for ${doctor.name}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              startContent={<ArrowLeft className="h-4 w-4" />}
              variant="bordered"
              onPress={() => router.push("/dashboard/doctors")}
            >
              Directory
            </Button>
            <Button
              color="primary"
              size="sm"
              startContent={<CalendarPlus className="h-4 w-4" />}
              onPress={() => router.push(`/dashboard/appointments?doctorId=${doctor.id}`)}
            >
              Book with Doctor
            </Button>
          </div>
        }
        badge={doctor.code}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Doctors", href: "/dashboard/doctors" },
          { label: doctor.name },
        ]}
        subtitle={`${doctor.speciality} · ${doctor.departmentName}`}
        title={doctor.name}
      />

      {/* Header Profile Card */}
      <Card className="border border-default-200 shadow-none">
        <CardBody className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar className="h-14 w-14 bg-primary/15 text-lg font-bold text-primary" name={doctor.name} />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-xs font-semibold">
                  {doctor.code}
                </span>
                <span className="text-xs font-medium text-primary">{doctor.qualification}</span>
                <span className="text-xs text-default-500">· {doctor.experienceYears} yrs experience</span>
                <StatusBadge status={doctor.availability} />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-default-600">
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-default-400" />
                  {doctor.phone}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-default-400" />
                  {doctor.email}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-default-400" />
                  {doctor.room} · Consultation Fee ₹{doctor.consultationFee}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 sm:w-56">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-default-400">
              Live Availability Status
            </span>
            <Select
              aria-label="Update doctor availability"
              selectedKeys={[doctor.availability]}
              size="sm"
              onSelectionChange={(keys) => {
                const val = Array.from(keys)[0] as DoctorAvailability;

                if (val) {
                  saasActions.updateDoctorAvailability(doctor.id, val);
                  toast.success(`Availability updated to ${val}.`);
                }
              }}
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <SelectItem key={opt}>{opt}</SelectItem>
              ))}
            </Select>
          </div>
        </CardBody>
      </Card>

      <Tabs aria-label="Doctor management sections" color="primary" variant="underlined">
        <Tab key="schedule" title="Schedule & Timings">
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-default-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Weekly OPD Consultation Roster</h3>
              </div>
              <Button
                color="primary"
                size="sm"
                startContent={<Save className="h-3.5 w-3.5" />}
                onPress={handleSaveSchedule}
              >
                Save Schedule
              </Button>
            </CardHeader>
            <CardBody className="space-y-4 p-5">
              <Input
                className="max-w-sm"
                label="Display Consultation Timings"
                size="sm"
                value={timingsDraft}
                onValueChange={setTimingsDraft}
              />
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {scheduleDraft.map((slot, idx) => (
                  <div
                    key={slot.day}
                    className="flex items-center justify-between gap-3 rounded-lg border border-default-200 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Switch
                        isSelected={slot.active}
                        size="sm"
                        onValueChange={(checked) =>
                          setScheduleDraft((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, active: checked } : s))
                          )
                        }
                      />
                      <span className="w-10 text-sm font-semibold text-foreground">{slot.day}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        className="w-28"
                        isDisabled={!slot.active}
                        size="sm"
                        type="time"
                        value={slot.start}
                        onValueChange={(v) =>
                          setScheduleDraft((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, start: v } : s))
                          )
                        }
                      />
                      <span className="text-xs text-default-400">to</span>
                      <Input
                        className="w-28"
                        isDisabled={!slot.active}
                        size="sm"
                        type="time"
                        value={slot.end}
                        onValueChange={(v) =>
                          setScheduleDraft((prev) =>
                            prev.map((s, i) => (i === idx ? { ...s, end: v } : s))
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </Tab>

        <Tab key="appointments" title={`Appointments (${appointments.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="space-y-2.5 p-5">
              {appointments.length === 0 ? (
                <EmptyState
                  description="No appointments assigned to this physician yet."
                  icon={<CalendarClock size={20} />}
                  title="No appointments scheduled"
                />
              ) : (
                appointments.map((a) => {
                  const pat = store.patients.find((p) => p.id === a.patientId);

                  return (
                    <div
                      key={a.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {pat ? `${pat.firstName} ${pat.lastName}` : a.patientId}{" "}
                          {a.tokenNumber && (
                            <span className="ml-1 rounded bg-default-100 px-1.5 py-0.5 font-mono text-[11px]">
                              {a.tokenNumber}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-default-500">
                          {formatDate(a.date)} at {a.time} · {a.appointmentType} — {a.reason}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="consultations" title={`Consultation History (${consultations.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="space-y-3 p-5">
              {consultations.length === 0 ? (
                <EmptyState
                  description="Completed OPD encounters for this physician will appear here."
                  icon={<Stethoscope size={20} />}
                  title="No consultation records yet"
                />
              ) : (
                consultations.map((c) => {
                  const pat = store.patients.find((p) => p.id === c.patientId);

                  return (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {pat ? `${pat.firstName} ${pat.lastName}` : c.patientId}
                          </span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs text-default-600">
                          {formatDate(c.date)} · Diagnosis: {c.diagnosis || "Pending"} ·{" "}
                          {c.prescriptions.length} Rx lines
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="bordered"
                        onPress={() => router.push(`/dashboard/opd?consultationId=${c.id}`)}
                      >
                        Open Encounter
                      </Button>
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>
        </Tab>
      </Tabs>
    </div>
  );
}
