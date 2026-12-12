"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Textarea,
} from "@heroui/react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FlaskConical,
  HeartPulse,
  Pill,
  Play,
  Plus,
  Printer,
  Save,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";

import {
  EmptyState,
  MetricCard,
  PageHeader,
  StatusBadge,
} from "@/components/ui";
import {
  type PrescriptionLine,
  type VitalSignsRecord,
  saasActions,
  useSaasStore,
} from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

const QUICK_MEDS = [
  { medication: "Paracetamol 500mg", dosage: "1 Tablet", frequency: "TID (After meals)", duration: "5 days" },
  { medication: "Pantoprazole 40mg", dosage: "1 Capsule", frequency: "OD (Before breakfast)", duration: "7 days" },
  { medication: "Amoxicillin 500mg", dosage: "1 Capsule", frequency: "TID", duration: "5 days" },
  { medication: "Metformin 500mg", dosage: "1 Tablet", frequency: "BD (With meals)", duration: "30 days" },
  { medication: "Amlodipine 5mg", dosage: "1 Tablet", frequency: "OD (Morning)", duration: "30 days" },
];

const QUICK_LABS = ["CBC", "HbA1c", "Lipid Profile", "LFT", "KFT", "Thyroid Profile", "Chest X-Ray"];

const EMPTY_VITALS: VitalSignsRecord = {
  bpSystolic: "120",
  bpDiastolic: "80",
  heartRate: "76",
  temperature: "36.8",
  spo2: "98",
  respiratoryRate: "16",
  weightKg: "70",
  heightCm: "170",
};

function OpdWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const store = useSaasStore();

  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [activeConsultationId, setActiveConsultationId] = useState<string>("");

  const [vitals, setVitals] = useState<VitalSignsRecord>(EMPTY_VITALS);
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [prescriptions, setPrescriptions] = useState<PrescriptionLine[]>([]);
  const [labOrders, setLabOrders] = useState<string[]>([]);
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpNotes, setFollowUpNotes] = useState("");

  const [newRx, setNewRx] = useState({
    medication: "",
    dosage: "1 Tablet",
    frequency: "BD",
    duration: "5 days",
    instructions: "",
  });

  // Resolve ?appointmentId or ?consultationId or auto-select first active consultation
  useEffect(() => {
    const reqApptId = searchParams.get("appointmentId");
    const reqConId = searchParams.get("consultationId");

    if (reqApptId) {
      const started = saasActions.startOpdConsultation(reqApptId);

      if (started) {
        setActiveConsultationId(started.id);
      }

      return;
    }

    if (reqConId && store.consultations.some((c) => c.id === reqConId)) {
      setActiveConsultationId(reqConId);

      return;
    }

    if (!activeConsultationId && store.consultations.length > 0) {
      const inProgress = store.consultations.find((c) => c.status === "In consultation");

      setActiveConsultationId(inProgress?.id || store.consultations[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, store.consultations.length]);

  const activeConsultation = useMemo(
    () => store.consultations.find((c) => c.id === activeConsultationId) || null,
    [store.consultations, activeConsultationId]
  );

  // Sync local editor fields when active consultation changes
  useEffect(() => {
    if (!activeConsultation) return;
    setVitals(activeConsultation.vitals);
    setChiefComplaint(activeConsultation.chiefComplaint);
    setClinicalNotes(activeConsultation.clinicalNotes);
    setDiagnosis(activeConsultation.diagnosis);
    setPrescriptions(activeConsultation.prescriptions);
    setLabOrders(activeConsultation.labOrders);
    setFollowUpDate(activeConsultation.followUpDate || "");
    setFollowUpNotes(activeConsultation.followUpNotes || "");
  }, [activeConsultation?.id]);

  const activePatient = useMemo(
    () => store.patients.find((p) => p.id === activeConsultation?.patientId) || null,
    [store.patients, activeConsultation?.patientId]
  );

  const activeDoctor = useMemo(
    () => store.doctors.find((d) => d.id === activeConsultation?.doctorId) || null,
    [store.doctors, activeConsultation?.doctorId]
  );

  const waitingAppointments = useMemo(
    () =>
      store.appointments.filter(
        (a) => a.status === "Waiting" || a.status === "Checked-in" || a.status === "Scheduled"
      ),
    [store.appointments]
  );

  const opdStats = useMemo(() => {
    const active = store.consultations.filter((c) => c.status === "In consultation").length;
    const completed = store.consultations.filter((c) => c.status === "Completed").length;
    const waiting = store.appointments.filter(
      (a) => a.status === "Waiting" || a.status === "Checked-in"
    ).length;
    const totalToday = store.appointments.filter((a) => a.date === todayIso).length;

    return { active, completed, waiting, totalToday };
  }, [store.consultations, store.appointments, todayIso]);

  const bmiValue = useMemo(() => {
    const w = parseFloat(vitals.weightKg);
    const hCm = parseFloat(vitals.heightCm);

    if (!w || !hCm) return "—";
    const hM = hCm / 100;

    return (w / (hM * hM)).toFixed(1);
  }, [vitals.weightKg, vitals.heightCm]);

  const vitalsAlerts = useMemo(() => {
    const alerts: string[] = [];
    const sys = Number(vitals.bpSystolic);
    const dia = Number(vitals.bpDiastolic);
    const spo2 = Number(vitals.spo2);
    const temp = Number(vitals.temperature);

    if (sys >= 140 || dia >= 90) alerts.push("Elevated BP");
    if (spo2 > 0 && spo2 < 94) alerts.push("Low SpO2");
    if (temp >= 38) alerts.push("Febrile");

    return alerts;
  }, [vitals]);

  const handleAddRx = (preset?: (typeof QUICK_MEDS)[number]) => {
    const payload = preset
      ? { ...preset, instructions: "Take as directed (Demo Rx)" }
      : newRx;

    if (!payload.medication.trim()) {
      toast.error("Medication name is required.");

      return;
    }

    setPrescriptions((prev) => [
      ...prev,
      {
        id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        medication: payload.medication.trim(),
        dosage: payload.dosage.trim() || "1 Dose",
        frequency: payload.frequency.trim() || "OD",
        duration: payload.duration.trim() || "5 days",
        instructions: payload.instructions.trim(),
      },
    ]);

    if (!preset) {
      setNewRx({
        medication: "",
        dosage: "1 Tablet",
        frequency: "BD",
        duration: "5 days",
        instructions: "",
      });
    }
  };

  const toggleLabOrder = (test: string) => {
    setLabOrders((prev) =>
      prev.includes(test) ? prev.filter((item) => item !== test) : [...prev, test]
    );
  };

  const handleSaveConsultation = (complete: boolean) => {
    if (!activeConsultation) return;
    if (complete && !diagnosis.trim()) {
      toast.error("Enter a provisional or final diagnosis before completing consultation.");

      return;
    }
    saasActions.saveOpdConsultation(
      activeConsultation.id,
      {
        vitals,
        chiefComplaint,
        clinicalNotes,
        diagnosis,
        prescriptions,
        labOrders,
        followUpDate: followUpDate || undefined,
        followUpNotes: followUpNotes || undefined,
      },
      complete
    );
    toast.success(
      complete
        ? "Consultation completed! Visit summary, Rx, and OPD bill recorded."
        : "Consultation progress saved."
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="no-print flex items-center gap-2">
            <Button
              size="sm"
              startContent={<Printer className="h-4 w-4" />}
              variant="bordered"
              onPress={() => window.print()}
            >
              Print Summary
            </Button>
            {activeConsultation && (
              <>
                <Button
                  size="sm"
                  startContent={<Save className="h-4 w-4" />}
                  variant="flat"
                  onPress={() => handleSaveConsultation(false)}
                >
                  Save Draft
                </Button>
                {activeConsultation.status !== "Completed" && (
                  <Button
                    color="primary"
                    size="sm"
                    startContent={<CheckCircle2 className="h-4 w-4" />}
                    onPress={() => handleSaveConsultation(true)}
                  >
                    Complete Consultation
                  </Button>
                )}
              </>
            )}
          </div>
        }
        badge="Fictional Demo Clinical Data"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "OPD Management" },
        ]}
        subtitle="Integrated outpatient consultation workspace: vitals capture, clinical notes, prescriptions, lab orders, and follow-up."
        title="OPD Consultation Workspace"
      />

      {/* Demo Clinical Notice */}
      <div className="no-print flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-xs text-warning-700 dark:text-warning">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>Prototype Notice:</strong> All vitals, clinical notes, and prescriptions in this
            workspace represent fictional demonstration data for client walkthroughs.
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={<Stethoscope size={16} />}
          label="Active OPD Encounters"
          subtitle="Currently in room"
          tone="primary"
          value={opdStats.active}
        />
        <MetricCard
          icon={<Clock size={16} />}
          label="Waiting for Doctor"
          subtitle="Queue ready to call"
          tone="warning"
          value={opdStats.waiting}
        />
        <MetricCard
          icon={<CheckCircle2 size={16} />}
          label="Completed Consultations"
          subtitle="Signed off & billed"
          tone="success"
          value={opdStats.completed}
        />
        <MetricCard
          icon={<Activity size={16} />}
          label="Today's OPD Load"
          subtitle={formatDate(todayIso)}
          tone="default"
          value={opdStats.totalToday}
        />
      </div>

      {/* Queue & Encounter Switcher */}
      <Card className="no-print border border-default-200 shadow-none">
        <CardHeader className="flex items-center justify-between border-b border-default-100 px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-default-500">
            Consultations & Waiting Queue
          </span>
          <Button
            size="sm"
            variant="light"
            onPress={() => router.push("/dashboard/appointments")}
          >
            View All Appointments
          </Button>
        </CardHeader>
        <CardBody className="flex flex-row gap-2 overflow-x-auto p-3">
          {store.consultations.map((c) => {
            const pat = store.patients.find((p) => p.id === c.patientId);
            const selected = c.id === activeConsultation?.id;

            return (
              <button
                key={c.id}
                className={`flex min-w-[210px] shrink-0 flex-col items-start rounded-lg border p-2.5 text-left transition-colors ${
                  selected
                    ? "border-primary bg-primary/10"
                    : "border-default-200 hover:bg-default-50"
                }`}
                type="button"
                onClick={() => setActiveConsultationId(c.id)}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-primary">
                    {c.tokenNumber || "OPD"}
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-xs font-semibold text-foreground">
                  {pat ? `${pat.firstName} ${pat.lastName}` : c.patientId}
                </p>
                <p className="w-full truncate text-[11px] text-default-500">{c.chiefComplaint}</p>
              </button>
            );
          })}

          {waitingAppointments.slice(0, 4).map((a) => {
            const pat = store.patients.find((p) => p.id === a.patientId);

            return (
              <button
                key={a.id}
                className="flex min-w-[200px] shrink-0 flex-col items-start rounded-lg border border-dashed border-default-300 p-2.5 text-left hover:border-primary"
                type="button"
                onClick={() => {
                  const con = saasActions.startOpdConsultation(a.id);

                  if (con) {
                    setActiveConsultationId(con.id);
                    toast.success(`Called ${pat?.firstName ?? "patient"} into OPD room.`);
                  }
                }}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-default-500">
                    {a.tokenNumber || a.time}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                    <Play className="h-3 w-3" /> Call In
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-foreground">
                  {pat ? `${pat.firstName} ${pat.lastName}` : a.patientId}
                </p>
                <p className="w-full truncate text-[11px] text-default-500">{a.reason}</p>
              </button>
            );
          })}
        </CardBody>
      </Card>

      {!activeConsultation || !activePatient ? (
        <EmptyState
          action={
            <Button
              color="primary"
              size="sm"
              onPress={() => router.push("/dashboard/appointments")}
            >
              Open Appointment Queue
            </Button>
          }
          description="Select an encounter above or call a waiting patient from Appointments to begin consultation."
          icon={<Stethoscope size={20} />}
          title="No active OPD consultation selected"
        />
      ) : (
        /* 3-COLUMN CONSULTATION WORKSPACE */
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* LEFT: Patient Info, History & Allergies */}
          <div className="space-y-4 xl:col-span-3">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="border-b border-default-100 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    className="bg-primary/15 font-bold text-primary"
                    name={`${activePatient.firstName} ${activePatient.lastName}`}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {activePatient.firstName} {activePatient.lastName}
                    </p>
                    <p className="font-mono text-[11px] text-default-500">
                      {activePatient.patientCode} · {activePatient.gender} · Blood {activePatient.bloodType}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardBody className="space-y-4 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-default-500">Attending Physician</span>
                  <span className="font-semibold text-foreground">{activeDoctor?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-default-500">Encounter Status</span>
                  <StatusBadge status={activeConsultation.status} />
                </div>

                <div className="border-t border-default-100 pt-3">
                  <p className="mb-2 font-semibold uppercase tracking-wider text-danger">
                    Allergy Alerts
                  </p>
                  {activePatient.allergies.length === 0 ? (
                    <p className="text-default-400">No known allergies</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {activePatient.allergies.map((al) => (
                        <span
                          key={al}
                          className="rounded-full border border-danger/30 bg-danger/10 px-2.5 py-0.5 font-semibold text-danger"
                        >
                          {al}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-default-100 pt-3">
                  <p className="mb-2 font-semibold uppercase tracking-wider text-default-400">
                    Medical History
                  </p>
                  {activePatient.medicalHistory.length === 0 ? (
                    <p className="text-default-400">No chronic conditions recorded</p>
                  ) : (
                    <div className="space-y-1.5">
                      {activePatient.medicalHistory.map((h) => (
                        <div key={h.id} className="rounded bg-default-50 p-2">
                          <p className="font-semibold text-foreground">
                            {h.condition} ({h.diagnosedYear})
                          </p>
                          {h.notes && <p className="text-[11px] text-default-500">{h.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  className="no-print w-full"
                  size="sm"
                  variant="bordered"
                  onPress={() => router.push(`/dashboard/patients/${activePatient.id}`)}
                >
                  Open Full Patient Profile
                </Button>
              </CardBody>
            </Card>
          </div>

          {/* CENTER: Vital Signs & Clinical Notes */}
          <div className="space-y-4 xl:col-span-5">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center justify-between border-b border-default-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Vital Signs</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-default-100 px-2 py-0.5 text-[11px] font-semibold">
                    BMI {bmiValue}
                  </span>
                  {vitalsAlerts.length > 0 ? (
                    <StatusBadge status="Warning" />
                  ) : (
                    <StatusBadge status="Normal" />
                  )}
                </div>
              </CardHeader>
              <CardBody className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
                <Input
                  label="BP Systolic"
                  size="sm"
                  value={vitals.bpSystolic}
                  onValueChange={(v) => setVitals((s) => ({ ...s, bpSystolic: v }))}
                />
                <Input
                  label="BP Diastolic"
                  size="sm"
                  value={vitals.bpDiastolic}
                  onValueChange={(v) => setVitals((s) => ({ ...s, bpDiastolic: v }))}
                />
                <Input
                  label="Pulse (bpm)"
                  size="sm"
                  value={vitals.heartRate}
                  onValueChange={(v) => setVitals((s) => ({ ...s, heartRate: v }))}
                />
                <Input
                  label="Temp (°C)"
                  size="sm"
                  value={vitals.temperature}
                  onValueChange={(v) => setVitals((s) => ({ ...s, temperature: v }))}
                />
                <Input
                  label="SpO2 (%)"
                  size="sm"
                  value={vitals.spo2}
                  onValueChange={(v) => setVitals((s) => ({ ...s, spo2: v }))}
                />
                <Input
                  label="Resp Rate"
                  size="sm"
                  value={vitals.respiratoryRate}
                  onValueChange={(v) => setVitals((s) => ({ ...s, respiratoryRate: v }))}
                />
                <Input
                  label="Weight (kg)"
                  size="sm"
                  value={vitals.weightKg}
                  onValueChange={(v) => setVitals((s) => ({ ...s, weightKg: v }))}
                />
                <Input
                  label="Height (cm)"
                  size="sm"
                  value={vitals.heightCm}
                  onValueChange={(v) => setVitals((s) => ({ ...s, heightCm: v }))}
                />
              </CardBody>
            </Card>

            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center gap-2 border-b border-default-100 px-4 py-3">
                <ClipboardList className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Clinical Notes & Examination</h3>
              </CardHeader>
              <CardBody className="space-y-3 p-4">
                <Input
                  label="Chief Complaint"
                  placeholder="Presenting symptom and duration"
                  value={chiefComplaint}
                  onValueChange={setChiefComplaint}
                />
                <Textarea
                  label="Clinical Examination & History of Present Illness"
                  minRows={6}
                  placeholder="Document subjective history, physical examination findings, and clinical assessment..."
                  value={clinicalNotes}
                  onValueChange={setClinicalNotes}
                />
              </CardBody>
            </Card>
          </div>

          {/* RIGHT: Diagnosis, Prescription & Follow-up */}
          <div className="space-y-4 xl:col-span-4">
            <Card className="border border-default-200 shadow-none">
              <CardHeader className="flex items-center gap-2 border-b border-default-100 px-4 py-3">
                <Pill className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Diagnosis & Prescription (Demo Rx)</h3>
              </CardHeader>
              <CardBody className="space-y-4 p-4">
                <Input
                  isRequired
                  label="Diagnosis / Assessment"
                  placeholder="e.g. Essential Hypertension (Stage 1)"
                  value={diagnosis}
                  onValueChange={setDiagnosis}
                />

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-default-400">
                    Quick Add Demo Medications
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_MEDS.map((m) => (
                      <button
                        key={m.medication}
                        className="rounded-full border border-default-200 bg-default-50 px-2.5 py-1 text-[11px] font-medium hover:border-primary hover:text-primary"
                        type="button"
                        onClick={() => handleAddRx(m)}
                      >
                        + {m.medication}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Current Prescription List */}
                <div className="space-y-2">
                  {prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-default-200 bg-default-50/70 p-2.5"
                    >
                      <div className="text-xs">
                        <p className="font-semibold text-foreground">
                          {rx.medication} · {rx.dosage}
                        </p>
                        <p className="text-default-600">
                          {rx.frequency} · {rx.duration}
                        </p>
                      </div>
                      <button
                        aria-label="Remove medication"
                        className="no-print text-default-400 hover:text-danger"
                        type="button"
                        onClick={() =>
                          setPrescriptions((prev) => prev.filter((item) => item.id !== rx.id))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Custom Medication Line */}
                <div className="no-print space-y-2 rounded-lg border border-default-200 p-3">
                  <Input
                    placeholder="Custom drug name & strength"
                    size="sm"
                    value={newRx.medication}
                    onValueChange={(v) => setNewRx((r) => ({ ...r, medication: v }))}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Dose"
                      size="sm"
                      value={newRx.dosage}
                      onValueChange={(v) => setNewRx((r) => ({ ...r, dosage: v }))}
                    />
                    <Input
                      placeholder="Freq"
                      size="sm"
                      value={newRx.frequency}
                      onValueChange={(v) => setNewRx((r) => ({ ...r, frequency: v }))}
                    />
                    <Input
                      placeholder="Days"
                      size="sm"
                      value={newRx.duration}
                      onValueChange={(v) => setNewRx((r) => ({ ...r, duration: v }))}
                    />
                  </div>
                  <Button
                    className="w-full"
                    size="sm"
                    startContent={<Plus className="h-3.5 w-3.5" />}
                    variant="flat"
                    onPress={() => handleAddRx()}
                  >
                    Add Medication Line
                  </Button>
                </div>

                {/* Lab Orders */}
                <div className="space-y-2 border-t border-default-100 pt-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-default-400">
                    <FlaskConical className="h-3.5 w-3.5" /> Lab & Diagnostic Orders
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_LABS.map((lab) => {
                      const active = labOrders.includes(lab);

                      return (
                        <button
                          key={lab}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-primary bg-primary text-white"
                              : "border-default-200 text-default-600 hover:border-primary"
                          }`}
                          type="button"
                          onClick={() => toggleLabOrder(lab)}
                        >
                          {lab}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Follow-up */}
                <div className="space-y-2 border-t border-default-100 pt-3">
                  <Input
                    label="Follow-up Date"
                    size="sm"
                    type="date"
                    value={followUpDate}
                    onValueChange={setFollowUpDate}
                  />
                  <Textarea
                    label="Follow-up & Discharge Instructions"
                    minRows={2}
                    placeholder="Dietary advice, red flag symptoms, review plan..."
                    size="sm"
                    value={followUpNotes}
                    onValueChange={setFollowUpNotes}
                  />
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OpdPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-default-500">Loading OPD workspace...</div>}>
      <OpdWorkspaceContent />
    </Suspense>
  );
}
