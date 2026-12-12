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
  Textarea,
  useDisclosure,
} from "@heroui/react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Droplet,
  FileText,
  FlaskConical,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Pill,
  Plus,
  ShieldCheck,
  Stethoscope,
  Trash2,
  Upload,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import {
  type PatientDocumentItem,
  saasActions,
  useSaasStore,
} from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

function calcAge(dob: string): number {
  if (!dob) return 0;
  const b = new Date(dob);
  const t = new Date();
  let age = t.getFullYear() - b.getFullYear();

  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) {
    age -= 1;
  }

  return Math.max(0, age);
}

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const store = useSaasStore();
  const docModal = useDisclosure();

  const patient = useMemo(
    () => store.patients.find((p) => p.id === params?.id),
    [store.patients, params?.id]
  );

  const [newAllergy, setNewAllergy] = useState("");
  const [historyForm, setHistoryForm] = useState({
    condition: "",
    diagnosedYear: String(new Date().getFullYear()),
    notes: "",
  });
  const [docForm, setDocForm] = useState<{
    title: string;
    type: PatientDocumentItem["type"];
    fileName: string;
  }>({
    title: "",
    type: "Lab Report",
    fileName: "clinical-record.pdf",
  });

  const patientAppointments = useMemo(
    () =>
      store.appointments
        .filter((a) => a.patientId === patient?.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.appointments, patient?.id]
  );

  const patientConsultations = useMemo(
    () =>
      store.consultations
        .filter((c) => c.patientId === patient?.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [store.consultations, patient?.id]
  );

  const patientPrescriptions = useMemo(
    () =>
      patientConsultations.flatMap((c) => {
        const doc = store.doctors.find((d) => d.id === c.doctorId);

        return c.prescriptions.map((rx) => ({
          ...rx,
          date: c.date,
          diagnosis: c.diagnosis,
          doctorName: doc?.name ?? "Attending Physician",
          consultationId: c.id,
        }));
      }),
    [patientConsultations, store.doctors]
  );

  const patientLabReports = useMemo(
    () => store.labReports.filter((r) => r.patientId === patient?.id),
    [store.labReports, patient?.id]
  );

  const patientInvoices = useMemo(
    () => store.invoices.filter((i) => i.patientId === patient?.id),
    [store.invoices, patient?.id]
  );

  const timeline = useMemo(() => {
    if (!patient) return [];
    const items: Array<{
      id: string;
      date: string;
      kind: "Consultation" | "Appointment" | "Lab" | "Invoice" | "Document";
      title: string;
      subtitle: string;
      status: string;
    }> = [];

    patientConsultations.forEach((c) => {
      const doc = store.doctors.find((d) => d.id === c.doctorId);

      items.push({
        id: `tl-${c.id}`,
        date: c.date,
        kind: "Consultation",
        title: c.diagnosis || c.chiefComplaint || "OPD Consultation",
        subtitle: `${doc?.name ?? "Doctor"} · ${c.prescriptions.length} Rx lines`,
        status: c.status,
      });
    });

    patientAppointments.forEach((a) => {
      const doc = store.doctors.find((d) => d.id === a.doctorId);

      items.push({
        id: `tl-${a.id}`,
        date: a.date,
        kind: "Appointment",
        title: `${a.appointmentType} (${a.time})`,
        subtitle: `${doc?.name ?? "Doctor"} · ${a.reason}`,
        status: a.status,
      });
    });

    patientLabReports.forEach((r) => {
      items.push({
        id: `tl-${r.id}`,
        date: r.date,
        kind: "Lab",
        title: `${r.testName}: ${r.result}`,
        subtitle: `Ordered by ${r.orderedBy} (Ref: ${r.referenceRange})`,
        status: r.flag,
      });
    });

    patient.documents.forEach((d) => {
      items.push({
        id: `tl-${d.id}`,
        date: d.uploadedAt,
        kind: "Document",
        title: d.title,
        subtitle: `${d.type} · ${d.fileName}`,
        status: "Verified",
      });
    });

    return items.sort((a, b) => b.date.localeCompare(a.date));
  }, [patient, patientConsultations, patientAppointments, patientLabReports, store.doctors]);

  if (!patient) {
    return (
      <div className="space-y-6">
        <PageHeader
          actions={
            <Button
              size="sm"
              startContent={<ArrowLeft className="h-4 w-4" />}
              variant="bordered"
              onPress={() => router.push("/dashboard/patients")}
            >
              Back to Directory
            </Button>
          }
          title="Patient Not Found"
        />
        <EmptyState
          action={
            <Button
              color="primary"
              size="sm"
              onPress={() => router.push("/dashboard/patients")}
            >
              Return to Patient Directory
            </Button>
          }
          description="The requested patient record could not be located in the active workspace."
          icon={<HeartPulse size={20} />}
          title="Patient record unavailable"
        />
      </div>
    );
  }

  const age = calcAge(patient.dateOfBirth);

  const handleAddAllergy = () => {
    if (!newAllergy.trim()) {
      toast.error("Enter an allergen name first.");

      return;
    }
    saasActions.addPatientAllergy(patient.id, newAllergy);
    setNewAllergy("");
    toast.success("Allergy recorded on patient profile.");
  };

  const handleAddHistory = () => {
    if (!historyForm.condition.trim()) {
      toast.error("Condition name is required.");

      return;
    }
    saasActions.addPatientHistory(patient.id, {
      condition: historyForm.condition.trim(),
      diagnosedYear: historyForm.diagnosedYear.trim() || String(new Date().getFullYear()),
      notes: historyForm.notes.trim(),
    });
    setHistoryForm({ condition: "", diagnosedYear: String(new Date().getFullYear()), notes: "" });
    toast.success("Medical history entry added.");
  };

  const handleAddDocument = () => {
    if (!docForm.title.trim()) {
      toast.error("Document title is required.");

      return;
    }
    saasActions.addPatientDocument(patient.id, {
      title: docForm.title.trim(),
      type: docForm.type,
      fileName: docForm.fileName.trim() || "document.pdf",
      sizeKb: 240,
    });
    setDocForm({ title: "", type: "Lab Report", fileName: "clinical-record.pdf" });
    docModal.onClose();
    toast.success("Document metadata uploaded to patient file.");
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
              onPress={() => router.push("/dashboard/patients")}
            >
              Directory
            </Button>
            <Button
              color="primary"
              size="sm"
              startContent={<CalendarPlus className="h-4 w-4" />}
              onPress={() => router.push(`/dashboard/appointments?patientId=${patient.id}`)}
            >
              Book Appointment
            </Button>
          </div>
        }
        badge={patient.patientCode}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Patients", href: "/dashboard/patients" },
          { label: `${patient.firstName} ${patient.lastName}` },
        ]}
        subtitle={`Registered ${formatDate(patient.createdAt)} · Fictional Demo Record`}
        title={`${patient.firstName} ${patient.lastName}`}
      />

      {/* Profile Header Summary Card */}
      <Card className="border border-default-200 shadow-none">
        <CardBody className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar
              className="h-14 w-14 bg-primary/15 text-lg font-bold text-primary"
              name={`${patient.firstName} ${patient.lastName}`}
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                  {patient.patientCode}
                </span>
                <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-semibold text-danger">
                  <Droplet className="mr-1 inline h-3 w-3" />
                  Blood Group {patient.bloodType}
                </span>
                <span className="text-xs text-default-500">
                  {patient.gender} · {age} yrs (DOB {formatDate(patient.dateOfBirth)})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-default-600">
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-default-400" />
                  {patient.phone}
                </span>
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-default-400" />
                  {patient.email}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-default-400" />
                  {patient.address}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-default-400">
              Allergy & Risk Flags
            </span>
            <div className="flex flex-wrap gap-1.5">
              {patient.allergies.length > 0 ? (
                patient.allergies.map((allergy) => (
                  <span
                    key={allergy}
                    className="inline-flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2.5 py-0.5 text-xs font-semibold text-danger"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {allergy}
                  </span>
                ))
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3 w-3" />
                  No Known Allergies
                </span>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* 8-Tab Longitudinal Workspace */}
      <Tabs aria-label="Patient profile sections" color="primary" variant="underlined">
        <Tab key="overview" title="Overview">
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Demographics & Emergency */}
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="border-b border-default-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-foreground">Demographics & Emergency Contact</h3>
              </CardHeader>
              <CardBody className="space-y-3 p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-default-500">Full Name</span>
                  <span className="font-medium text-foreground">
                    {patient.firstName} {patient.lastName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-default-500">Date of Birth</span>
                  <span className="font-medium">{formatDate(patient.dateOfBirth)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-default-500">Gender</span>
                  <span className="font-medium">{patient.gender}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-default-500">Blood Group</span>
                  <span className="font-semibold text-danger">{patient.bloodType}</span>
                </div>
                <div className="border-t border-default-100 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-default-400">
                    Emergency Contact
                  </p>
                  <p className="mt-1 font-medium text-foreground">{patient.emergencyContactName}</p>
                  <p className="text-xs text-default-500">{patient.emergencyContactPhone}</p>
                </div>
              </CardBody>
            </Card>

            {/* Chronological Medical Timeline */}
            <Card className="border border-default-200 shadow-none lg:col-span-2">
              <CardHeader className="border-b border-default-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-foreground">Chronological Medical Timeline</h3>
              </CardHeader>
              <CardBody className="p-5">
                {timeline.length === 0 ? (
                  <EmptyState
                    description="Clinical encounters, labs, and documents will appear here chronologically."
                    icon={<CalendarDays size={20} />}
                    title="No recorded clinical events"
                  />
                ) : (
                  <div className="space-y-4">
                    {timeline.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-4 border-l-2 border-primary/30 pl-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                              {ev.kind}
                            </span>
                            <span className="text-xs text-default-400">· {formatDate(ev.date)}</span>
                          </div>
                          <p className="text-sm font-semibold text-foreground">{ev.title}</p>
                          <p className="text-xs text-default-500">{ev.subtitle}</p>
                        </div>
                        <StatusBadge status={ev.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </Tab>

        <Tab key="history" title={`Medical History (${patient.medicalHistory.length})`}>
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Conditions */}
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="border-b border-default-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold">Chronic Conditions & Past History</h3>
              </CardHeader>
              <CardBody className="space-y-4 p-5">
                <div className="space-y-2">
                  {patient.medicalHistory.length === 0 ? (
                    <p className="text-sm text-default-500">No medical conditions documented.</p>
                  ) : (
                    patient.medicalHistory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-default-200 bg-default-50/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-foreground">{item.condition}</span>
                          <span className="text-xs text-default-500">Since {item.diagnosedYear}</span>
                        </div>
                        {item.notes && <p className="mt-1 text-xs text-default-600">{item.notes}</p>}
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-2 border-t border-default-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-default-500">
                    Add Condition
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Input
                      className="sm:col-span-2"
                      placeholder="Condition (e.g. Asthma)"
                      size="sm"
                      value={historyForm.condition}
                      onValueChange={(v) => setHistoryForm((h) => ({ ...h, condition: v }))}
                    />
                    <Input
                      placeholder="Year"
                      size="sm"
                      value={historyForm.diagnosedYear}
                      onValueChange={(v) => setHistoryForm((h) => ({ ...h, diagnosedYear: v }))}
                    />
                  </div>
                  <Textarea
                    minRows={2}
                    placeholder="Clinical context notes..."
                    size="sm"
                    value={historyForm.notes}
                    onValueChange={(v) => setHistoryForm((h) => ({ ...h, notes: v }))}
                  />
                  <Button
                    color="primary"
                    size="sm"
                    startContent={<Plus className="h-3.5 w-3.5" />}
                    onPress={handleAddHistory}
                  >
                    Add Medical History
                  </Button>
                </div>
              </CardBody>
            </Card>

            {/* Allergies */}
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="border-b border-default-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold">Known Allergies & Contraindications</h3>
              </CardHeader>
              <CardBody className="space-y-4 p-5">
                <div className="flex flex-wrap gap-2">
                  {patient.allergies.length === 0 ? (
                    <p className="text-sm text-default-500">No known drug or food allergies.</p>
                  ) : (
                    patient.allergies.map((allergy) => (
                      <div
                        key={allergy}
                        className="inline-flex items-center gap-2 rounded-full border border-danger/30 bg-danger/10 px-3 py-1 text-xs font-semibold text-danger"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>{allergy}</span>
                        <button
                          aria-label={`Remove ${allergy}`}
                          className="hover:opacity-75"
                          type="button"
                          onClick={() => {
                            saasActions.removePatientAllergy(patient.id, allergy);
                            toast.success(`Removed ${allergy}`);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex gap-2 border-t border-default-100 pt-4">
                  <Input
                    placeholder="Add allergen (e.g. Penicillin, Latex)"
                    size="sm"
                    value={newAllergy}
                    onValueChange={setNewAllergy}
                  />
                  <Button color="danger" size="sm" variant="flat" onPress={handleAddAllergy}>
                    Add Allergy
                  </Button>
                </div>
              </CardBody>
            </Card>
          </div>
        </Tab>

        <Tab key="visits" title={`Visits (${patientAppointments.length + patientConsultations.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="space-y-3 p-5">
              {patientConsultations.length === 0 && patientAppointments.length === 0 ? (
                <EmptyState
                  action={
                    <Button
                      color="primary"
                      size="sm"
                      onPress={() => router.push(`/dashboard/appointments?patientId=${patient.id}`)}
                    >
                      Book Appointment
                    </Button>
                  }
                  description="No outpatient consultations or scheduled visits yet."
                  icon={<Stethoscope size={20} />}
                  title="No visits found"
                />
              ) : (
                <div className="space-y-3">
                  {patientConsultations.map((c) => {
                    const doc = store.doctors.find((d) => d.id === c.doctorId);

                    return (
                      <div
                        key={c.id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {c.diagnosis || c.chiefComplaint}
                            </span>
                            <StatusBadge status={c.status} />
                            {c.tokenNumber && (
                              <span className="rounded bg-default-100 px-1.5 py-0.5 font-mono text-[11px]">
                                {c.tokenNumber}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-default-500">
                            {formatDate(c.date)} · {doc?.name ?? "Doctor"} · Vitals: BP {c.vitals.bpSystolic}/{c.vitals.bpDiastolic}, HR {c.vitals.heartRate} bpm, SpO2 {c.vitals.spo2}%
                          </p>
                          {c.clinicalNotes && (
                            <p className="text-xs text-default-600">{c.clinicalNotes}</p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="bordered"
                          onPress={() => router.push(`/dashboard/opd?consultationId=${c.id}`)}
                        >
                          Open OPD Workspace
                        </Button>
                      </div>
                    );
                  })}

                  {patientAppointments.map((a) => {
                    const doc = store.doctors.find((d) => d.id === a.doctorId);

                    return (
                      <div
                        key={a.id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 bg-default-50/50 p-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {a.appointmentType} · {formatDate(a.date)} at {a.time}
                          </p>
                          <p className="text-xs text-default-500">
                            {doc?.name ?? "Doctor"} — {a.reason}
                          </p>
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="prescriptions" title={`Prescriptions (${patientPrescriptions.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="p-5">
              {patientPrescriptions.length === 0 ? (
                <EmptyState
                  description="Prescriptions generated during OPD consultations will appear here."
                  icon={<Pill size={20} />}
                  title="No prescriptions yet"
                />
              ) : (
                <div className="space-y-3">
                  {patientPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {rx.medication} · <span className="text-primary">{rx.dosage}</span>
                        </p>
                        <p className="text-xs text-default-600">
                          {rx.frequency} · Duration: {rx.duration}
                          {rx.instructions ? ` · ${rx.instructions}` : ""}
                        </p>
                        <p className="mt-1 text-[11px] text-default-400">
                          Prescribed on {formatDate(rx.date)} by {rx.doctorName}
                          {rx.diagnosis ? ` (${rx.diagnosis})` : ""}
                        </p>
                      </div>
                      <StatusBadge status="Active" />
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="labs" title={`Lab Reports (${patientLabReports.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="p-5">
              {patientLabReports.length === 0 ? (
                <EmptyState
                  description="Diagnostic lab tests ordered for this patient appear here."
                  icon={<FlaskConical size={20} />}
                  title="No lab reports available"
                />
              ) : (
                <div className="space-y-3">
                  {patientLabReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{rep.testName}</span>
                          <span className="rounded bg-default-100 px-2 py-0.5 text-[11px] text-default-600">
                            {rep.category}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-default-600">
                          Result: <strong className="text-foreground">{rep.result}</strong> · Ref Range: {rep.referenceRange}
                        </p>
                        <p className="text-[11px] text-default-400">
                          {formatDate(rep.date)} · Ordered by {rep.orderedBy}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={rep.flag} />
                        <StatusBadge status={rep.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="documents" title={`Documents (${patient.documents.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between border-b border-default-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold">Clinical & Consent Documents</h3>
              <Button
                color="primary"
                size="sm"
                startContent={<Upload className="h-3.5 w-3.5" />}
                onPress={docModal.onOpen}
              >
                Upload Document
              </Button>
            </CardHeader>
            <CardBody className="p-5">
              {patient.documents.length === 0 ? (
                <EmptyState
                  action={
                    <Button color="primary" size="sm" onPress={docModal.onOpen}>
                      Upload Document
                    </Button>
                  }
                  description="Upload referrals, lab scans, or signed consent forms."
                  icon={<FileText size={20} />}
                  title="No documents uploaded"
                />
              ) : (
                <div className="space-y-2.5">
                  {patient.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-default-200 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{doc.title}</p>
                          <p className="text-xs text-default-500">
                            {doc.type} · {doc.fileName} ({doc.sizeKb} KB) · Uploaded {formatDate(doc.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="light"
                        onPress={() => toast.success(`Previewing ${doc.fileName} (demo file)`)}
                      >
                        View
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="billing" title={`Billing (${patientInvoices.length})`}>
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardBody className="p-5">
              {patientInvoices.length === 0 ? (
                <EmptyState
                  description="Consultation invoices and itemized charges appear automatically after completed visits."
                  icon={<CreditCard size={20} />}
                  title="No invoices recorded"
                />
              ) : (
                <div className="space-y-3">
                  {patientInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-default-200 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {inv.invoiceNumber}
                          </span>
                          <StatusBadge status={inv.status} />
                        </div>
                        <p className="mt-1 text-sm font-medium text-foreground">{inv.description}</p>
                        <p className="text-xs text-default-500">
                          {formatDate(inv.date)} · Paid: ₹{inv.paid.toLocaleString("en-IN")} / ₹{inv.total.toLocaleString("en-IN")}
                        </p>
                      </div>
                      {inv.status !== "Paid" && (
                        <Button
                          color="success"
                          size="sm"
                          variant="flat"
                          onPress={() => {
                            saasActions.payInvoice(inv.id);
                            toast.success(`Payment recorded for ${inv.invoiceNumber}.`);
                          }}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Tab>

        <Tab key="consent" title="Consent">
          <Card className="mt-4 border border-default-200 shadow-none">
            <CardHeader className="border-b border-default-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Consent & Authorization Records</h3>
              </div>
            </CardHeader>
            <CardBody className="space-y-3 p-5">
              {patient.consents.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-default-200 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">{c.type}</p>
                    <p className="text-xs text-default-500">
                      Last updated {formatDate(c.updatedAt)} · Status:{" "}
                      {c.accepted ? "Authorized" : "Withdrawn / Pending"}
                    </p>
                  </div>
                  <Switch
                    isSelected={c.accepted}
                    size="sm"
                    onValueChange={() => {
                      saasActions.togglePatientConsent(patient.id, c.id);
                      toast.success(`Updated consent status for ${c.type}.`);
                    }}
                  />
                </div>
              ))}
            </CardBody>
          </Card>
        </Tab>
      </Tabs>

      {/* Upload Document Modal */}
      <Modal isOpen={docModal.isOpen} onClose={docModal.onClose}>
        <ModalContent>
          <ModalHeader>Upload Clinical Document (Metadata)</ModalHeader>
          <ModalBody className="space-y-3">
            <Input
              isRequired
              label="Document Title"
              placeholder="e.g. Chest X-Ray Report"
              value={docForm.title}
              onValueChange={(v) => setDocForm((d) => ({ ...d, title: v }))}
            />
            <Select
              label="Document Category"
              selectedKeys={[docForm.type]}
              onSelectionChange={(keys) => {
                const val = Array.from(keys)[0] as PatientDocumentItem["type"];

                if (val) setDocForm((d) => ({ ...d, type: val }));
              }}
            >
              <SelectItem key="Lab Report">Lab Report</SelectItem>
              <SelectItem key="Imaging">Imaging</SelectItem>
              <SelectItem key="Referral">Referral</SelectItem>
              <SelectItem key="Discharge Summary">Discharge Summary</SelectItem>
              <SelectItem key="Consent Form">Consent Form</SelectItem>
            </Select>
            <Input
              label="File Name"
              placeholder="report.pdf"
              value={docForm.fileName}
              onValueChange={(v) => setDocForm((d) => ({ ...d, fileName: v }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={docModal.onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleAddDocument}>
              Attach Document
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
