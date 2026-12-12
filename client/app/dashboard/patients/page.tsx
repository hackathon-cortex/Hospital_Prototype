"use client";

import React, { Suspense, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  Checkbox,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Pagination,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Textarea,
  Tooltip,
  useDisclosure,
} from "@heroui/react";
import {
  AlertTriangle,
  CalendarPlus,
  Download,
  Edit,
  Eye,
  HeartPulse,
  Phone,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  EmptyState,
  FilterDropdown,
  MetricCard,
  PageHeader,
  SearchInput,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { type DemoPatient, saasActions, useSaasStore } from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const PAGE_SIZE = 8;

function calcAge(dob: string): number {
  if (!dob) return 0;
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();

  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }

  return Math.max(0, age);
}

function PatientsDirectoryContent() {
  const router = useRouter();
  const { canWrite } = useAuth();
  const store = useSaasStore();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [bloodFilter, setBloodFilter] = useState("ALL");
  const [allergyFilter, setAllergyFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [editingPatient, setEditingPatient] = useState<DemoPatient | null>(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "1990-01-15",
    gender: "Male" as "Male" | "Female" | "Other",
    phone: "",
    email: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    bloodType: "O+",
    allergiesText: "",
    initialCondition: "",
    initialYear: String(new Date().getFullYear()),
    consentAccepted: true,
  });

  const canModify = canWrite("patients");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return store.patients.filter((p) => {
      const fullName = `${p.firstName} ${p.lastName}`.toLowerCase();
      const matchesQ =
        !q ||
        fullName.includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      const matchesGender = genderFilter === "ALL" || p.gender === genderFilter;
      const matchesBlood = bloodFilter === "ALL" || p.bloodType === bloodFilter;
      const matchesAllergy =
        allergyFilter === "ALL" ||
        (allergyFilter === "YES" && p.allergies.length > 0) ||
        (allergyFilter === "NONE" && p.allergies.length === 0);

      return matchesQ && matchesGender && matchesBlood && matchesAllergy;
    });
  }, [store.patients, search, genderFilter, bloodFilter, allergyFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const stats = useMemo(() => {
    const total = store.patients.length;
    const withAllergies = store.patients.filter((p) => p.allergies.length > 0).length;
    const consented = store.patients.filter((p) =>
      p.consents.some((c) => c.accepted)
    ).length;
    const monthPrefix = new Date().toISOString().slice(0, 7);
    const thisMonth = store.patients.filter((p) => p.createdAt.startsWith(monthPrefix)).length;

    return { total, withAllergies, consented, thisMonth };
  }, [store.patients]);

  const openAddModal = () => {
    setEditingPatient(null);
    setForm({
      firstName: "",
      lastName: "",
      dateOfBirth: "1992-05-12",
      gender: "Male",
      phone: "",
      email: "",
      address: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      bloodType: "O+",
      allergiesText: "",
      initialCondition: "",
      initialYear: String(new Date().getFullYear()),
      consentAccepted: true,
    });
    onOpen();
  };

  const openEditModal = (patient: DemoPatient) => {
    setEditingPatient(patient);
    setForm({
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergencyContactName: patient.emergencyContactName,
      emergencyContactPhone: patient.emergencyContactPhone,
      bloodType: patient.bloodType,
      allergiesText: patient.allergies.join(", "),
      initialCondition: "",
      initialYear: String(new Date().getFullYear()),
      consentAccepted: patient.consents.some((c) => c.accepted),
    });
    onOpen();
  };

  const handleSubmit = () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error("First name and last name are required.");

      return;
    }
    if (!form.dateOfBirth) {
      toast.error("Date of birth is required.");

      return;
    }
    if (new Date(form.dateOfBirth) > new Date()) {
      toast.error("Date of birth cannot be in the future.");

      return;
    }
    if (!form.phone.trim() || form.phone.trim().length < 7) {
      toast.error("Please enter a valid contact phone number.");

      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error("Please enter a valid email address.");

      return;
    }

    const allergies = form.allergiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingPatient) {
      saasActions.updatePatient(editingPatient.id, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContactPhone: form.emergencyContactPhone.trim(),
        bloodType: form.bloodType,
        allergies,
      });
      toast.success(`Updated patient profile (${editingPatient.patientCode}).`);
      onClose();

      return;
    }

    const created = saasActions.addPatient({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      phone: form.phone.trim(),
      email: form.email.trim() || `${form.firstName.trim().toLowerCase()}@patient.demo`,
      address: form.address.trim() || "Central Metro District",
      emergencyContactName: form.emergencyContactName.trim() || "Primary Family Contact",
      emergencyContactPhone: form.emergencyContactPhone.trim() || form.phone.trim(),
      bloodType: form.bloodType,
      allergies,
      branchId: store.currentBranchId,
      medicalHistory: form.initialCondition.trim()
        ? [
            {
              id: `mh-${Date.now()}`,
              condition: form.initialCondition.trim(),
              diagnosedYear: form.initialYear.trim() || String(new Date().getFullYear()),
              notes: "Recorded at registration",
            },
          ]
        : [],
      consents: [
        {
          id: `c-${Date.now()}`,
          type: "Outpatient Treatment & Data Consent",
          accepted: form.consentAccepted,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      ],
    });

    toast.success(`Registered ${created.firstName} ${created.lastName} (${created.patientCode}).`);
    setPage(1);
    onClose();
  };

  const handleExportCsv = () => {
    const header = "Patient ID,First Name,Last Name,Gender,DOB,Blood Group,Phone,Email,Allergies,Registered";
    const rows = filtered.map((p) =>
      [
        p.patientCode,
        p.firstName,
        p.lastName,
        p.gender,
        p.dateOfBirth,
        p.bloodType,
        `"${p.phone}"`,
        p.email,
        `"${p.allergies.join("; ")}"`,
        p.createdAt,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `patient-directory-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported demo patient directory CSV.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              startContent={<Download className="h-4 w-4" />}
              variant="bordered"
              onPress={handleExportCsv}
            >
              Export CSV
            </Button>
            {canModify && (
              <Button
                color="primary"
                size="sm"
                startContent={<Plus className="h-4 w-4" />}
                onPress={openAddModal}
              >
                Register Patient
              </Button>
            )}
          </div>
        }
        badge={`${filtered.length} records`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Patient Management" },
        ]}
        subtitle="Master patient index, clinical risk flags, consent tracking, and longitudinal records (Fictional Demo Data)."
        title="Patient Directory"
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={<Users size={16} />}
          label="Total Registered Patients"
          subtitle="Active demo master index"
          tone="primary"
          value={stats.total}
        />
        <MetricCard
          icon={<AlertTriangle size={16} />}
          label="Patients with Allergies"
          subtitle="Clinical warning flagged"
          tone="warning"
          value={stats.withAllergies}
        />
        <MetricCard
          icon={<ShieldCheck size={16} />}
          label="Signed Consents"
          subtitle="HIPAA/treatment forms on file"
          tone="success"
          value={stats.consented}
        />
        <MetricCard
          icon={<HeartPulse size={16} />}
          label="New This Month"
          subtitle="Added in current cycle"
          tone="default"
          value={stats.thisMonth}
        />
      </div>

      {/* Filters Bar */}
      <Card className="border border-default-200 shadow-none">
        <CardBody className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <SearchInput
              className="w-full sm:w-80"
              placeholder="Search patient ID, name, phone, or email..."
              value={search}
              onValueChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
            />
            <FilterDropdown
              label="Gender"
              options={[
                { value: "ALL", label: "All Genders" },
                { value: "Male", label: "Male" },
                { value: "Female", label: "Female" },
                { value: "Other", label: "Other" },
              ]}
              value={genderFilter}
              onChange={(v) => {
                setGenderFilter(v);
                setPage(1);
              }}
            />
            <FilterDropdown
              label="Blood Group"
              options={[
                { value: "ALL", label: "All Blood Groups" },
                ...BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg })),
              ]}
              value={bloodFilter}
              onChange={(v) => {
                setBloodFilter(v);
                setPage(1);
              }}
            />
            <FilterDropdown
              label="Allergies"
              options={[
                { value: "ALL", label: "All Allergy Status" },
                { value: "YES", label: "Has Known Allergies" },
                { value: "NONE", label: "No Known Allergies" },
              ]}
              value={allergyFilter}
              onChange={(v) => {
                setAllergyFilter(v);
                setPage(1);
              }}
            />
          </div>
          {(search || genderFilter !== "ALL" || bloodFilter !== "ALL" || allergyFilter !== "ALL") && (
            <Button
              size="sm"
              variant="light"
              onPress={() => {
                setSearch("");
                setGenderFilter("ALL");
                setBloodFilter("ALL");
                setAllergyFilter("ALL");
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          )}
        </CardBody>
      </Card>

      {/* Directory Table */}
      <Card className="border border-default-200 shadow-none">
        <CardBody className="p-0">
          {paged.length === 0 ? (
            <EmptyState
              action={
                canModify ? (
                  <Button color="primary" size="sm" onPress={openAddModal}>
                    Register First Patient
                  </Button>
                ) : undefined
              }
              description="No patients matched your current search or filter criteria."
              icon={<Users size={20} />}
              title="No matching patients"
            />
          ) : (
            <Table aria-label="Patient directory table" removeWrapper>
              <TableHeader>
                <TableColumn>PATIENT ID</TableColumn>
                <TableColumn>PATIENT</TableColumn>
                <TableColumn>GENDER / AGE</TableColumn>
                <TableColumn>CONTACT</TableColumn>
                <TableColumn>BLOOD</TableColumn>
                <TableColumn>ALLERGIES</TableColumn>
                <TableColumn>REGISTERED</TableColumn>
                <TableColumn align="end">ACTIONS</TableColumn>
              </TableHeader>
              <TableBody>
                {paged.map((p) => {
                  const age = calcAge(p.dateOfBirth);

                  return (
                    <TableRow
                      key={p.id}
                      className="transition-colors hover:bg-default-50"
                    >
                      <TableCell>
                        <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {p.patientCode}
                        </span>
                      </TableCell>
                      <TableCell>
                        <button
                          className="flex items-center gap-2.5 text-left hover:underline"
                          type="button"
                          onClick={() => router.push(`/dashboard/patients/${p.id}`)}
                        >
                          <Avatar
                            className="bg-primary/15 text-primary font-semibold"
                            name={`${p.firstName} ${p.lastName}`}
                            size="sm"
                          />
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {p.firstName} {p.lastName}
                            </p>
                            <p className="text-xs text-default-500">{p.email}</p>
                          </div>
                        </button>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-foreground">{p.gender}</span>
                        <span className="text-xs text-default-500"> · {age} yrs</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-xs text-default-700">
                          <Phone className="h-3.5 w-3.5 text-default-400" />
                          <span>{p.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="rounded-full border border-danger/20 bg-danger/10 px-2 py-0.5 text-xs font-semibold text-danger">
                          {p.bloodType}
                        </span>
                      </TableCell>
                      <TableCell>
                        {p.allergies.length > 0 ? (
                          <StatusBadge status={`${p.allergies.length} Alert`} />
                        ) : (
                          <span className="text-xs text-default-400">None known</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-default-600">{formatDate(p.createdAt)}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip content="Open Full Profile">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              onPress={() => router.push(`/dashboard/patients/${p.id}`)}
                            >
                              <Eye className="h-4 w-4 text-primary" />
                            </Button>
                          </Tooltip>
                          <Tooltip content="Book Appointment">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="light"
                              onPress={() => router.push(`/dashboard/appointments?patientId=${p.id}`)}
                            >
                              <CalendarPlus className="h-4 w-4 text-default-600" />
                            </Button>
                          </Tooltip>
                          {canModify && (
                            <Tooltip content="Edit Details">
                              <Button
                                isIconOnly
                                size="sm"
                                variant="light"
                                onPress={() => openEditModal(p)}
                              >
                                <Edit className="h-4 w-4 text-default-600" />
                              </Button>
                            </Tooltip>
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

      {totalPages > 1 && (
        <div className="flex justify-center">
          <Pagination page={safePage} total={totalPages} onChange={setPage} />
        </div>
      )}

      {/* Register / Edit Patient Modal */}
      <Modal isOpen={isOpen} scrollBehavior="inside" size="2xl" onClose={onClose}>
        <ModalContent>
          <ModalHeader className="flex flex-col gap-0.5">
            <span>{editingPatient ? `Edit Patient · ${editingPatient.patientCode}` : "Register New Patient"}</span>
            <span className="text-xs font-normal text-default-500">
              {editingPatient
                ? "Update patient demographics and emergency details."
                : "Generates a unique PAT-XXXX ID linked across appointments, OPD, and billing."}
            </span>
          </ModalHeader>
          <ModalBody className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                isRequired
                label="First Name"
                placeholder="e.g. Aarav"
                value={form.firstName}
                onValueChange={(v) => setForm((f) => ({ ...f, firstName: v }))}
              />
              <Input
                isRequired
                label="Last Name"
                placeholder="e.g. Sharma"
                value={form.lastName}
                onValueChange={(v) => setForm((f) => ({ ...f, lastName: v }))}
              />
              <Input
                isRequired
                label="Date of Birth"
                type="date"
                value={form.dateOfBirth}
                onValueChange={(v) => setForm((f) => ({ ...f, dateOfBirth: v }))}
              />
              <Select
                isRequired
                label="Gender"
                selectedKeys={[form.gender]}
                onSelectionChange={(keys) => {
                  const val = Array.from(keys)[0] as "Male" | "Female" | "Other";

                  if (val) setForm((f) => ({ ...f, gender: val }));
                }}
              >
                <SelectItem key="Male">Male</SelectItem>
                <SelectItem key="Female">Female</SelectItem>
                <SelectItem key="Other">Other</SelectItem>
              </Select>
              <Input
                isRequired
                label="Phone Number"
                placeholder="+1-555-0199"
                value={form.phone}
                onValueChange={(v) => setForm((f) => ({ ...f, phone: v }))}
              />
              <Input
                label="Email Address"
                placeholder="patient@example.demo"
                type="email"
                value={form.email}
                onValueChange={(v) => setForm((f) => ({ ...f, email: v }))}
              />
              <Select
                label="Blood Group"
                selectedKeys={[form.bloodType]}
                onSelectionChange={(keys) => {
                  const val = String(Array.from(keys)[0] || "O+");

                  setForm((f) => ({ ...f, bloodType: val }));
                }}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <SelectItem key={bg}>{bg}</SelectItem>
                ))}
              </Select>
              <Input
                label="Known Allergies (comma-separated)"
                placeholder="e.g. Penicillin, Sulfa drugs"
                value={form.allergiesText}
                onValueChange={(v) => setForm((f) => ({ ...f, allergiesText: v }))}
              />
            </div>

            <Textarea
              label="Residential Address"
              minRows={2}
              placeholder="Street address, city, postal code"
              value={form.address}
              onValueChange={(v) => setForm((f) => ({ ...f, address: v }))}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Emergency Contact Name"
                placeholder="e.g. Priya Sharma"
                value={form.emergencyContactName}
                onValueChange={(v) => setForm((f) => ({ ...f, emergencyContactName: v }))}
              />
              <Input
                label="Emergency Contact Phone"
                placeholder="+1-555-0144"
                value={form.emergencyContactPhone}
                onValueChange={(v) => setForm((f) => ({ ...f, emergencyContactPhone: v }))}
              />
            </div>

            {!editingPatient && (
              <div className="space-y-3 rounded-lg border border-default-200 bg-default-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-default-500">
                  Initial Medical History & Consent
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    className="sm:col-span-2"
                    label="Pre-existing Condition (Optional)"
                    placeholder="e.g. Type 2 Diabetes"
                    value={form.initialCondition}
                    onValueChange={(v) => setForm((f) => ({ ...f, initialCondition: v }))}
                  />
                  <Input
                    label="Year Diagnosed"
                    placeholder="2020"
                    value={form.initialYear}
                    onValueChange={(v) => setForm((f) => ({ ...f, initialYear: v }))}
                  />
                </div>
                <Checkbox
                  isSelected={form.consentAccepted}
                  size="sm"
                  onValueChange={(v) => setForm((f) => ({ ...f, consentAccepted: v }))}
                >
                  Patient has signed general outpatient treatment & clinical record consent.
                </Checkbox>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleSubmit}>
              {editingPatient ? "Save Changes" : "Register Patient"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

export default function PatientsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-default-500">Loading patient directory...</div>}>
      <PatientsDirectoryContent />
    </Suspense>
  );
}
