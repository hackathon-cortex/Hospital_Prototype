"use client";

import React, { useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardBody,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Select,
  SelectItem,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  useDisclosure,
} from "@heroui/react";
import {
  Activity,
  Clock,
  Eye,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  Plus,
  Stethoscope,
  UserCheck,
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
import {
  type DoctorAvailability,
  saasActions,
  useSaasStore,
} from "@/lib/saasStore";

const AVAILABILITY_OPTIONS: DoctorAvailability[] = [
  "Available",
  "In Consultation",
  "On Break",
  "Off Duty",
];

export default function DoctorsPage() {
  const router = useRouter();
  const store = useSaasStore();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");

  const [form, setForm] = useState({
    name: "",
    speciality: "",
    departmentId: store.departments[0]?.id || "dept-cardio",
    email: "",
    phone: "",
    qualification: "MBBS, MD",
    experienceYears: "8",
    consultationFee: "800",
    room: "OPD-205",
    timings: "09:00 AM - 05:00 PM",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return store.doctors.filter((d) => {
      const matchesQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.speciality.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.departmentName.toLowerCase().includes(q);
      const matchesDept = departmentFilter === "ALL" || d.departmentId === departmentFilter;
      const matchesAvail = availabilityFilter === "ALL" || d.availability === availabilityFilter;

      return matchesQ && matchesDept && matchesAvail;
    });
  }, [store.doctors, search, departmentFilter, availabilityFilter]);

  const stats = useMemo(() => {
    const total = store.doctors.length;
    const available = store.doctors.filter((d) => d.availability === "Available").length;
    const inConsult = store.doctors.filter((d) => d.availability === "In Consultation").length;
    const specialities = new Set(store.doctors.map((d) => d.speciality)).size;

    return { total, available, inConsult, specialities };
  }, [store.doctors]);

  const handleAddDoctor = () => {
    if (!form.name.trim() || !form.speciality.trim()) {
      toast.error("Doctor name and speciality are required.");

      return;
    }
    if (!form.phone.trim()) {
      toast.error("Contact phone is required.");

      return;
    }
    const dept = store.departments.find((d) => d.id === form.departmentId);
    const created = saasActions.addDoctor({
      name: form.name.trim().startsWith("Dr.") ? form.name.trim() : `Dr. ${form.name.trim()}`,
      speciality: form.speciality.trim(),
      departmentId: form.departmentId,
      departmentName: dept?.name ?? "General Medicine",
      branchId: store.currentBranchId,
      email:
        form.email.trim() ||
        `${form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".")}@mediqueue.demo`,
      phone: form.phone.trim(),
      qualification: form.qualification.trim() || "MBBS, MD",
      experienceYears: Math.max(1, Number(form.experienceYears) || 5),
      consultationFee: Math.max(100, Number(form.consultationFee) || 800),
      room: form.room.trim() || "OPD-105",
      availability: "Available",
      timings: form.timings.trim() || "09:00 AM - 05:00 PM",
    });

    toast.success(`Added ${created.name} (${created.code}) to medical staff.`);
    setForm({
      name: "",
      speciality: "",
      departmentId: store.departments[0]?.id || "dept-cardio",
      email: "",
      phone: "",
      qualification: "MBBS, MD",
      experienceYears: "8",
      consultationFee: "800",
      room: "OPD-205",
      timings: "09:00 AM - 05:00 PM",
    });
    onClose();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-default-200 bg-background p-0.5">
              <Button
                isIconOnly
                size="sm"
                variant={viewMode === "grid" ? "flat" : "light"}
                onPress={() => setViewMode("grid")}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant={viewMode === "table" ? "flat" : "light"}
                onPress={() => setViewMode("table")}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            <Button
              color="primary"
              size="sm"
              startContent={<Plus className="h-4 w-4" />}
              onPress={onOpen}
            >
              Add Doctor
            </Button>
          </div>
        }
        badge={`${filtered.length} clinicians`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Doctor Management" },
        ]}
        subtitle="Manage attending physicians, specialities, outpatient schedules, and live clinical availability."
        title="Doctor Directory"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={<Stethoscope size={16} />}
          label="Total Attending Doctors"
          subtitle="Active roster"
          tone="primary"
          value={stats.total}
        />
        <MetricCard
          icon={<UserCheck size={16} />}
          label="Available Now"
          subtitle="Ready for walk-ins / queue"
          tone="success"
          value={stats.available}
        />
        <MetricCard
          icon={<Activity size={16} />}
          label="In Consultation"
          subtitle="Currently in OPD rooms"
          tone="warning"
          value={stats.inConsult}
        />
        <MetricCard
          icon={<Clock size={16} />}
          label="Specialities Covered"
          subtitle="Active clinical departments"
          tone="default"
          value={stats.specialities}
        />
      </div>

      {/* Filters */}
      <Card className="border border-default-200 shadow-none">
        <CardBody className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput
            className="w-full sm:w-80"
            placeholder="Search doctor name, code, or speciality..."
            value={search}
            onValueChange={setSearch}
          />
          <FilterDropdown
            label="Department"
            options={[
              { value: "ALL", label: "All Departments" },
              ...store.departments.map((d) => ({ value: d.id, label: d.name })),
            ]}
            value={departmentFilter}
            onChange={setDepartmentFilter}
          />
          <FilterDropdown
            label="Availability"
            options={[
              { value: "ALL", label: "All Statuses" },
              ...AVAILABILITY_OPTIONS.map((a) => ({ value: a, label: a })),
            ]}
            value={availabilityFilter}
            onChange={setAvailabilityFilter}
          />
        </CardBody>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          action={
            <Button color="primary" size="sm" onPress={onOpen}>
              Add Doctor
            </Button>
          }
          description="No clinicians matched the selected department or availability filters."
          icon={<Stethoscope size={20} />}
          title="No matching doctors"
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc) => {
            const apptCount = store.appointments.filter((a) => a.doctorId === doc.id).length;

            return (
              <Card
                key={doc.id}
                className="border border-default-200 shadow-none transition-colors hover:border-primary/40"
              >
                <CardBody className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar
                        className="bg-primary/15 font-bold text-primary"
                        name={doc.name}
                        size="md"
                      />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{doc.name}</p>
                        <p className="text-xs font-medium text-primary">{doc.speciality}</p>
                        <p className="text-[11px] text-default-400">
                          {doc.code} · {doc.qualification}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={doc.availability} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-default-50 p-3 text-xs">
                    <div>
                      <span className="text-default-400">Department</span>
                      <p className="font-medium text-foreground">{doc.departmentName}</p>
                    </div>
                    <div>
                      <span className="text-default-400">Room / Fee</span>
                      <p className="font-medium text-foreground">
                        {doc.room} · ₹{doc.consultationFee}
                      </p>
                    </div>
                    <div>
                      <span className="text-default-400">Timings</span>
                      <p className="font-medium text-foreground">{doc.timings}</p>
                    </div>
                    <div>
                      <span className="text-default-400">Scheduled Visits</span>
                      <p className="font-medium text-foreground">{apptCount} bookings</p>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-default-600">
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-default-400" />
                      <span>{doc.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-default-400" />
                      <span className="truncate">{doc.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-default-100 pt-3">
                    <Select
                      aria-label="Availability status"
                      className="max-w-[155px]"
                      selectedKeys={[doc.availability]}
                      size="sm"
                      onSelectionChange={(keys) => {
                        const val = Array.from(keys)[0] as DoctorAvailability;

                        if (val) {
                          saasActions.updateDoctorAvailability(doc.id, val);
                          toast.success(`${doc.name} marked ${val}.`);
                        }
                      }}
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <SelectItem key={opt}>{opt}</SelectItem>
                      ))}
                    </Select>

                    <Button
                      color="primary"
                      size="sm"
                      startContent={<Eye className="h-3.5 w-3.5" />}
                      variant="flat"
                      onPress={() => router.push(`/dashboard/doctors/${doc.id}`)}
                    >
                      Profile
                    </Button>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border border-default-200 shadow-none">
          <CardBody className="p-0">
            <Table aria-label="Doctor directory table" removeWrapper>
              <TableHeader>
                <TableColumn>DOCTOR</TableColumn>
                <TableColumn>SPECIALITY</TableColumn>
                <TableColumn>DEPARTMENT</TableColumn>
                <TableColumn>CONTACT</TableColumn>
                <TableColumn>TIMINGS & ROOM</TableColumn>
                <TableColumn>AVAILABILITY</TableColumn>
                <TableColumn align="end">ACTIONS</TableColumn>
              </TableHeader>
              <TableBody>
                {filtered.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="bg-primary/15 text-primary" name={doc.name} size="sm" />
                        <div>
                          <p className="text-sm font-semibold">{doc.name}</p>
                          <p className="text-xs text-default-500">
                            {doc.code} · {doc.experienceYears} yrs exp
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-foreground">{doc.speciality}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-default-600">{doc.departmentName}</span>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs text-default-600">
                        <p>{doc.phone}</p>
                        <p className="text-default-400">{doc.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs text-default-600">
                        <p>{doc.timings}</p>
                        <p className="flex items-center gap-1 text-default-400">
                          <MapPin className="h-3 w-3" /> {doc.room}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={doc.availability} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="flat"
                          onPress={() => router.push(`/dashboard/doctors/${doc.id}`)}
                        >
                          Manage
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardBody>
        </Card>
      )}

      {/* Add Doctor Modal */}
      <Modal isOpen={isOpen} scrollBehavior="inside" size="xl" onClose={onClose}>
        <ModalContent>
          <ModalHeader>Add Attending Physician</ModalHeader>
          <ModalBody className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                isRequired
                label="Doctor Full Name"
                placeholder="e.g. Dr. Priya Menon"
                value={form.name}
                onValueChange={(v) => setForm((f) => ({ ...f, name: v }))}
              />
              <Input
                isRequired
                label="Speciality"
                placeholder="e.g. Endocrinology"
                value={form.speciality}
                onValueChange={(v) => setForm((f) => ({ ...f, speciality: v }))}
              />
              <Select
                label="Department"
                selectedKeys={[form.departmentId]}
                onSelectionChange={(keys) => {
                  const val = String(Array.from(keys)[0] || "");

                  if (val) setForm((f) => ({ ...f, departmentId: val }));
                }}
              >
                {store.departments.map((d) => (
                  <SelectItem key={d.id}>{d.name}</SelectItem>
                ))}
              </Select>
              <Input
                label="Qualification"
                placeholder="MBBS, MD"
                value={form.qualification}
                onValueChange={(v) => setForm((f) => ({ ...f, qualification: v }))}
              />
              <Input
                isRequired
                label="Contact Phone"
                placeholder="+1-555-0244"
                value={form.phone}
                onValueChange={(v) => setForm((f) => ({ ...f, phone: v }))}
              />
              <Input
                label="Email Address"
                placeholder="doctor@mediqueue.demo"
                value={form.email}
                onValueChange={(v) => setForm((f) => ({ ...f, email: v }))}
              />
              <Input
                label="Experience (Years)"
                type="number"
                value={form.experienceYears}
                onValueChange={(v) => setForm((f) => ({ ...f, experienceYears: v }))}
              />
              <Input
                label="Consultation Fee (₹)"
                type="number"
                value={form.consultationFee}
                onValueChange={(v) => setForm((f) => ({ ...f, consultationFee: v }))}
              />
              <Input
                label="OPD Room"
                placeholder="OPD-205"
                value={form.room}
                onValueChange={(v) => setForm((f) => ({ ...f, room: v }))}
              />
              <Input
                label="Default Consultation Timings"
                placeholder="09:00 AM - 05:00 PM"
                value={form.timings}
                onValueChange={(v) => setForm((f) => ({ ...f, timings: v }))}
              />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleAddDoctor}>
              Save Doctor
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
