"use client";

import React, { useMemo, useState } from "react";
import {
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
import { BedDouble, CheckCircle2, HeartPulse, Plus, Users } from "lucide-react";
import toast from "react-hot-toast";

import { EmptyState, MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { type DemoAdmission, saasActions, useSaasStore } from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

const WARDS = ["Cardiology Step-Down", "General Surgical Ward", "Medical ICU", "Pediatric Wing", "Orthopedic Unit"];

export default function IpdPage() {
  const store = useSaasStore();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const [form, setForm] = useState({
    patientId: "",
    doctorId: "",
    ward: WARDS[0],
    bed: "B-104",
    diagnosis: "",
    status: "Admitted" as DemoAdmission["status"],
  });

  const activeAdmissions = useMemo(
    () => store.admissions.filter((a) => a.status !== "Discharged"),
    [store.admissions]
  );

  const icuCount = useMemo(
    () => activeAdmissions.filter((a) => a.status === "ICU").length,
    [activeAdmissions]
  );

  const handleOpenAdmit = () => {
    setForm({
      patientId: store.patients[0]?.id || "",
      doctorId: store.doctors[0]?.id || "",
      ward: WARDS[0],
      bed: `W-${100 + store.admissions.length + 1}`,
      diagnosis: "",
      status: "Admitted",
    });
    onOpen();
  };

  const handleAdmit = () => {
    if (!form.patientId || !form.doctorId || !form.diagnosis.trim()) {
      toast.error("Select patient, doctor, and admission diagnosis.");

      return;
    }
    saasActions.admitPatient({
      patientId: form.patientId,
      doctorId: form.doctorId,
      ward: form.ward,
      bed: form.bed.trim() || "W-101",
      diagnosis: form.diagnosis.trim(),
      status: form.status,
    });
    toast.success(`Patient admitted to ${form.ward} (${form.bed}).`);
    onClose();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            color="primary"
            size="sm"
            startContent={<Plus className="h-4 w-4" />}
            onPress={handleOpenAdmit}
          >
            Admit Patient
          </Button>
        }
        badge={`${activeAdmissions.length} active inpatients`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "IPD & Wards" },
        ]}
        subtitle="Inpatient ward census, bed allocation, nursing status, and discharge workflow."
        title="IPD & Ward Management"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={<BedDouble size={16} />}
          label="Active Admissions"
          subtitle="Currently occupying ward beds"
          tone="primary"
          value={activeAdmissions.length}
        />
        <MetricCard
          icon={<HeartPulse size={16} />}
          label="ICU Escalations"
          subtitle="High-acuity beds"
          tone="danger"
          value={icuCount}
        />
        <MetricCard
          icon={<Users size={16} />}
          label="Total Discharged"
          subtitle="Completed inpatient stays"
          tone="success"
          value={store.admissions.filter((a) => a.status === "Discharged").length}
        />
      </div>

      <Card className="border border-default-200 shadow-none">
        <CardBody className="p-0">
          {store.admissions.length === 0 ? (
            <EmptyState
              action={
                <Button color="primary" size="sm" onPress={handleOpenAdmit}>
                  Admit First Patient
                </Button>
              }
              description="No inpatient admissions recorded."
              icon={<BedDouble size={20} />}
              title="No IPD admissions"
            />
          ) : (
            <Table aria-label="Inpatient admissions table" removeWrapper>
              <TableHeader>
                <TableColumn>PATIENT</TableColumn>
                <TableColumn>WARD & BED</TableColumn>
                <TableColumn>ATTENDING DOCTOR</TableColumn>
                <TableColumn>DIAGNOSIS</TableColumn>
                <TableColumn>ADMITTED</TableColumn>
                <TableColumn>STATUS</TableColumn>
                <TableColumn align="end">ACTIONS</TableColumn>
              </TableHeader>
              <TableBody>
                {store.admissions.map((adm) => {
                  const pat = store.patients.find((p) => p.id === adm.patientId);
                  const doc = store.doctors.find((d) => d.id === adm.doctorId);

                  return (
                    <TableRow key={adm.id}>
                      <TableCell>
                        <p className="text-sm font-semibold">
                          {pat ? `${pat.firstName} ${pat.lastName}` : adm.patientId}
                        </p>
                        <p className="font-mono text-[11px] text-default-400">{pat?.patientCode}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{adm.ward}</p>
                        <p className="font-mono text-xs text-primary">{adm.bed}</p>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{doc?.name ?? adm.doctorId}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-default-700">{adm.diagnosis}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-default-500">{formatDate(adm.admittedAt)}</span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={adm.status} />
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          {adm.status !== "Discharged" && (
                            <Button
                              color="success"
                              size="sm"
                              startContent={<CheckCircle2 className="h-3.5 w-3.5" />}
                              variant="flat"
                              onPress={() => {
                                saasActions.dischargePatient(adm.id);
                                toast.success("Patient discharged and bed released.");
                              }}
                            >
                              Discharge
                            </Button>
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

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Admit Patient to Ward</ModalHeader>
          <ModalBody className="space-y-3">
            <Select
              label="Patient"
              selectedKeys={form.patientId ? [form.patientId] : []}
              onSelectionChange={(keys) => setForm((f) => ({ ...f, patientId: String(Array.from(keys)[0] || "") }))}
            >
              {store.patients.map((p) => (
                <SelectItem key={p.id}>{`${p.patientCode} — ${p.firstName} ${p.lastName}`}</SelectItem>
              ))}
            </Select>
            <Select
              label="Attending Doctor"
              selectedKeys={form.doctorId ? [form.doctorId] : []}
              onSelectionChange={(keys) => setForm((f) => ({ ...f, doctorId: String(Array.from(keys)[0] || "") }))}
            >
              {store.doctors.map((d) => (
                <SelectItem key={d.id}>{d.name}</SelectItem>
              ))}
            </Select>
            <Select
              label="Ward"
              selectedKeys={[form.ward]}
              onSelectionChange={(keys) => setForm((f) => ({ ...f, ward: String(Array.from(keys)[0] || WARDS[0]) }))}
            >
              {WARDS.map((w) => (
                <SelectItem key={w}>{w}</SelectItem>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Bed Number"
                value={form.bed}
                onValueChange={(v) => setForm((f) => ({ ...f, bed: v }))}
              />
              <Select
                label="Acuity"
                selectedKeys={[form.status]}
                onSelectionChange={(keys) =>
                  setForm((f) => ({ ...f, status: Array.from(keys)[0] as DemoAdmission["status"] }))
                }
              >
                <SelectItem key="Admitted">Admitted</SelectItem>
                <SelectItem key="Observation">Observation</SelectItem>
                <SelectItem key="ICU">ICU</SelectItem>
              </Select>
            </div>
            <Input
              isRequired
              label="Primary Admission Diagnosis"
              placeholder="e.g. Acute Coronary Observation"
              value={form.diagnosis}
              onValueChange={(v) => setForm((f) => ({ ...f, diagnosis: v }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleAdmit}>
              Confirm Admission
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
