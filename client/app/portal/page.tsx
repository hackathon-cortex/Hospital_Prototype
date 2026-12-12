"use client";

import React, { useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Switch,
  Tab,
  Tabs,
  useDisclosure,
} from "@heroui/react";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Pill,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

import { EmptyState, MetricCard, StatusBadge } from "@/components/ui";
import { type AppointmentType, saasActions, useSaasStore } from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

export default function PatientPortalPage() {
  const store = useSaasStore();
  const bookModal = useDisclosure();

  const [selectedPatientId, setSelectedPatientId] = useState("pat-1");
  const activePatient = useMemo(
    () => store.patients.find((p) => p.id === selectedPatientId) || store.patients[0],
    [store.patients, selectedPatientId]
  );

  const [bookForm, setBookForm] = useState({
    doctorId: "",
    date: new Date().toISOString().slice(0, 10),
    time: "11:00",
    reason: "",
  });

  const myAppointments = useMemo(
    () =>
      store.appointments
        .filter((a) => a.patientId === activePatient?.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.appointments, activePatient?.id]
  );

  const myPrescriptions = useMemo(
    () =>
      store.consultations
        .filter((c) => c.patientId === activePatient?.id)
        .flatMap((c) => {
          const doc = store.doctors.find((d) => d.id === c.doctorId);

          return c.prescriptions.map((rx) => ({
            ...rx,
            date: c.date,
            doctorName: doc?.name ?? "Physician",
          }));
        }),
    [store.consultations, store.doctors, activePatient?.id]
  );

  const myLabs = useMemo(
    () => store.labReports.filter((r) => r.patientId === activePatient?.id),
    [store.labReports, activePatient?.id]
  );

  const myInvoices = useMemo(
    () => store.invoices.filter((i) => i.patientId === activePatient?.id),
    [store.invoices, activePatient?.id]
  );

  const handleBookSelfAppointment = () => {
    if (!activePatient || !bookForm.doctorId || !bookForm.reason.trim()) {
      toast.error("Choose a physician and enter reason for visit.");

      return;
    }
    const doc = store.doctors.find((d) => d.id === bookForm.doctorId);

    saasActions.bookAppointment({
      patientId: activePatient.id,
      doctorId: bookForm.doctorId,
      departmentId: doc?.departmentId || store.departments[0]?.id || "dept-gen",
      date: bookForm.date,
      time: bookForm.time,
      appointmentType: "OPD Consultation" as AppointmentType,
      reason: bookForm.reason.trim(),
    });
    toast.success("Appointment request submitted to hospital desk!");
    bookModal.onClose();
  };

  if (!activePatient) return null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-background">
      {/* Top Patient Portal Header */}
      <header className="sticky top-0 z-20 border-b border-default-200 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">MediQueue Patient Portal</p>
              <p className="text-[11px] text-default-500">Personal Health Records & Appointments (Demo)</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Select
              aria-label="Switch demo patient account"
              className="w-56"
              selectedKeys={[activePatient.id]}
              size="sm"
              onSelectionChange={(keys) => {
                const val = String(Array.from(keys)[0] || "");

                if (val) setSelectedPatientId(val);
              }}
            >
              {store.patients.map((p) => (
                <SelectItem key={p.id}>{`${p.firstName} ${p.lastName} (${p.patientCode})`}</SelectItem>
              ))}
            </Select>

            <Button
              as={Link}
              href="/dashboard"
              size="sm"
              startContent={<ArrowLeft className="h-3.5 w-3.5" />}
              variant="bordered"
            >
              Hospital Console
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Welcome Banner */}
        <Card className="border border-default-200 shadow-none">
          <CardBody className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <Avatar
                className="h-14 w-14 bg-primary/15 text-lg font-bold text-primary"
                name={`${activePatient.firstName} ${activePatient.lastName}`}
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-foreground">
                    Welcome, {activePatient.firstName} {activePatient.lastName}
                  </h1>
                  <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-xs font-semibold">
                    {activePatient.patientCode}
                  </span>
                </div>
                <p className="text-xs text-default-500">
                  Blood Group {activePatient.bloodType} · {activePatient.phone} · {activePatient.email}
                </p>
              </div>
            </div>

            <Button
              color="primary"
              startContent={<CalendarPlus className="h-4 w-4" />}
              onPress={() => {
                setBookForm({
                  doctorId: store.doctors[0]?.id || "",
                  date: new Date().toISOString().slice(0, 10),
                  time: "11:00",
                  reason: "",
                });
                bookModal.onOpen();
              }}
            >
              Book Appointment
            </Button>
          </CardBody>
        </Card>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            icon={<CalendarDays size={16} />}
            label="My Appointments"
            tone="primary"
            value={myAppointments.length}
          />
          <MetricCard
            icon={<Pill size={16} />}
            label="Active Prescriptions"
            tone="success"
            value={myPrescriptions.length}
          />
          <MetricCard
            icon={<FlaskConical size={16} />}
            label="Lab Reports"
            tone="warning"
            value={myLabs.length}
          />
          <MetricCard
            icon={<CreditCard size={16} />}
            label="Pending Invoices"
            tone="danger"
            value={myInvoices.filter((i) => i.status !== "Paid").length}
          />
        </div>

        <Tabs aria-label="Patient portal tabs" color="primary" variant="underlined">
          <Tab key="appointments" title={`Appointments (${myAppointments.length})`}>
            <Card className="mt-4 border border-default-200 shadow-none">
              <CardBody className="space-y-3 p-5">
                {myAppointments.length === 0 ? (
                  <EmptyState
                    description="Book an outpatient consultation online."
                    icon={<CalendarDays size={20} />}
                    title="No upcoming appointments"
                  />
                ) : (
                  myAppointments.map((a) => {
                    const doc = store.doctors.find((d) => d.id === a.doctorId);

                    return (
                      <div
                        key={a.id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {doc?.name ?? "Doctor"} · {doc?.speciality}
                          </p>
                          <p className="text-xs text-default-500">
                            {formatDate(a.date)} at {a.time} · {a.reason}
                            {a.tokenNumber ? ` · Token ${a.tokenNumber}` : ""}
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

          <Tab key="prescriptions" title={`Prescriptions (${myPrescriptions.length})`}>
            <Card className="mt-4 border border-default-200 shadow-none">
              <CardBody className="space-y-3 p-5">
                {myPrescriptions.length === 0 ? (
                  <EmptyState
                    description="Medications prescribed by your doctor will show here."
                    icon={<Pill size={20} />}
                    title="No prescriptions on file"
                  />
                ) : (
                  myPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="flex items-center justify-between rounded-lg border border-default-200 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {rx.medication} · <span className="text-primary">{rx.dosage}</span>
                        </p>
                        <p className="text-xs text-default-500">
                          {rx.frequency} · {rx.duration} · {rx.doctorName} ({formatDate(rx.date)})
                        </p>
                      </div>
                      <StatusBadge status="Active" />
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </Tab>

          <Tab key="labs" title={`Lab Reports (${myLabs.length})`}>
            <Card className="mt-4 border border-default-200 shadow-none">
              <CardBody className="space-y-3 p-5">
                {myLabs.length === 0 ? (
                  <EmptyState
                    description="Diagnostic results will appear once released."
                    icon={<FlaskConical size={20} />}
                    title="No lab reports yet"
                  />
                ) : (
                  myLabs.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold">{rep.testName}</p>
                        <p className="text-xs text-default-500">
                          Result: <strong>{rep.result}</strong> (Ref: {rep.referenceRange}) · {formatDate(rep.date)}
                        </p>
                      </div>
                      <StatusBadge status={rep.flag} />
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </Tab>

          <Tab key="billing" title={`Billing (${myInvoices.length})`}>
            <Card className="mt-4 border border-default-200 shadow-none">
              <CardBody className="space-y-3 p-5">
                {myInvoices.length === 0 ? (
                  <EmptyState
                    description="Invoices will appear after clinical visits."
                    icon={<FileText size={20} />}
                    title="No billing history"
                  />
                ) : (
                  myInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold">
                          {inv.invoiceNumber} — {inv.description}
                        </p>
                        <p className="text-xs text-default-500">
                          {formatDate(inv.date)} · Total ₹{inv.total.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={inv.status} />
                        {inv.status !== "Paid" && (
                          <Button
                            color="primary"
                            size="sm"
                            variant="flat"
                            onPress={() => {
                              saasActions.payInvoice(inv.id);
                              toast.success(`Paid ${inv.invoiceNumber} (demo payment).`);
                            }}
                          >
                            Pay Now
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </Tab>

          <Tab key="consent" title="Consents & Privacy">
            <Card className="mt-4 border border-default-200 shadow-none">
              <CardHeader className="border-b border-default-100 px-5 py-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Manage Clinical Consents</h3>
                </div>
              </CardHeader>
              <CardBody className="space-y-3 p-5">
                {activePatient.consents.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-default-200 p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold">{c.type}</p>
                      <p className="text-xs text-default-500">Updated {formatDate(c.updatedAt)}</p>
                    </div>
                    <Switch
                      isSelected={c.accepted}
                      size="sm"
                      onValueChange={() => {
                        saasActions.togglePatientConsent(activePatient.id, c.id);
                        toast.success("Consent preference updated.");
                      }}
                    />
                  </div>
                ))}
              </CardBody>
            </Card>
          </Tab>
        </Tabs>
      </main>

      <Modal isOpen={bookModal.isOpen} onClose={bookModal.onClose}>
        <ModalContent>
          <ModalHeader>Request Appointment</ModalHeader>
          <ModalBody className="space-y-3">
            <Select
              label="Choose Physician"
              selectedKeys={bookForm.doctorId ? [bookForm.doctorId] : []}
              onSelectionChange={(keys) =>
                setBookForm((f) => ({ ...f, doctorId: String(Array.from(keys)[0] || "") }))
              }
            >
              {store.doctors.map((d) => (
                <SelectItem key={d.id}>{`${d.name} (${d.speciality})`}</SelectItem>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Preferred Date"
                type="date"
                value={bookForm.date}
                onValueChange={(v) => setBookForm((f) => ({ ...f, date: v }))}
              />
              <Select
                label="Time Slot"
                selectedKeys={[bookForm.time]}
                onSelectionChange={(keys) =>
                  setBookForm((f) => ({ ...f, time: String(Array.from(keys)[0] || "11:00") }))
                }
              >
                {["09:30", "10:30", "11:00", "14:00", "15:30", "16:30"].map((s) => (
                  <SelectItem key={s}>{s}</SelectItem>
                ))}
              </Select>
            </div>
            <Input
              isRequired
              label="Reason for Consultation"
              placeholder="e.g. Routine follow-up"
              value={bookForm.reason}
              onValueChange={(v) => setBookForm((f) => ({ ...f, reason: v }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={bookModal.onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleBookSelfAppointment}>
              Confirm Booking
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
