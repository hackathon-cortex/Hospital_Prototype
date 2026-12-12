"use client";

import React, { useState } from "react";
import {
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
  useDisclosure,
} from "@heroui/react";
import { Activity, AlertTriangle, Clock, Plus, Siren } from "lucide-react";
import toast from "react-hot-toast";

import { MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { useSaasStore } from "@/lib/saasStore";

type EmergencyCase = {
  id: string;
  bay: string;
  patientName: string;
  chiefComplaint: string;
  triageLevel: "Critical" | "Urgent" | "Observation";
  vitalsSummary: string;
  assignedDoctor: string;
  arrivedAgo: string;
};

const INITIAL_CASES: EmergencyCase[] = [
  {
    id: "er-1",
    bay: "ER-Bay 01",
    patientName: "Unknown / Walk-in Male (~52y)",
    chiefComplaint: "Acute substernal chest pain, diaphoresis",
    triageLevel: "Critical",
    vitalsSummary: "BP 168/102 · HR 112 · SpO2 93%",
    assignedDoctor: "Dr. Elena Vance",
    arrivedAgo: "6 mins ago",
  },
  {
    id: "er-2",
    bay: "ER-Bay 04",
    patientName: "Ananya Iyer (PAT-1004)",
    chiefComplaint: "Acute pediatric wheezing & respiratory distress",
    triageLevel: "Urgent",
    vitalsSummary: "HR 124 · SpO2 94% · Temp 38.1°C",
    assignedDoctor: "Dr. Kabir Bose",
    arrivedAgo: "19 mins ago",
  },
  {
    id: "er-3",
    bay: "ER-Obs 02",
    patientName: "Vikram Malhotra (PAT-1005)",
    chiefComplaint: "Minor ankle sprain after fall",
    triageLevel: "Observation",
    vitalsSummary: "BP 126/82 · HR 78 · SpO2 99%",
    assignedDoctor: "Dr. Arjun Verma",
    arrivedAgo: "42 mins ago",
  },
];

export default function EmergencyPage() {
  const store = useSaasStore();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [cases, setCases] = useState<EmergencyCase[]>(INITIAL_CASES);
  const [form, setForm] = useState({
    patientName: "",
    chiefComplaint: "",
    triageLevel: "Urgent" as EmergencyCase["triageLevel"],
    bay: "ER-Bay 05",
  });

  const handleAddCase = () => {
    if (!form.patientName.trim() || !form.chiefComplaint.trim()) {
      toast.error("Patient identifier and chief complaint are required.");

      return;
    }
    setCases((prev) => [
      {
        id: `er-${Date.now()}`,
        bay: form.bay,
        patientName: form.patientName.trim(),
        chiefComplaint: form.chiefComplaint.trim(),
        triageLevel: form.triageLevel,
        vitalsSummary: "Triage Vitals Pending",
        assignedDoctor: store.doctors[0]?.name ?? "ER Attending",
        arrivedAgo: "Just now",
      },
      ...prev,
    ]);
    setForm({ patientName: "", chiefComplaint: "", triageLevel: "Urgent", bay: "ER-Bay 05" });
    onClose();
    toast.success("Emergency triage case logged.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            color="danger"
            size="sm"
            startContent={<Plus className="h-4 w-4" />}
            onPress={onOpen}
          >
            New ER Triage
          </Button>
        }
        badge={`${cases.length} active bays`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Emergency & Triage" },
        ]}
        subtitle="Rapid emergency registration, acuity triage levels, bay assignment, and stabilization tracking (Demo Data)."
        title="Emergency Department"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={<Siren size={16} />}
          label="Critical (Red Triage)"
          subtitle="Immediate resuscitation"
          tone="danger"
          value={cases.filter((c) => c.triageLevel === "Critical").length}
        />
        <MetricCard
          icon={<AlertTriangle size={16} />}
          label="Urgent (Yellow Triage)"
          subtitle="Rapid assessment"
          tone="warning"
          value={cases.filter((c) => c.triageLevel === "Urgent").length}
        />
        <MetricCard
          icon={<Clock size={16} />}
          label="Median Door-to-Doc"
          subtitle="Target SLA < 10m"
          tone="success"
          value="7 min"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cases.map((er) => (
          <Card key={er.id} className="border border-default-200 shadow-none">
            <CardHeader className="flex items-center justify-between border-b border-default-100 px-5 py-3">
              <span className="font-mono text-xs font-bold text-foreground">{er.bay}</span>
              <StatusBadge status={er.triageLevel === "Critical" ? "Critical" : er.triageLevel === "Urgent" ? "Warning" : "Normal"} />
            </CardHeader>
            <CardBody className="space-y-3 p-5">
              <div>
                <p className="text-sm font-semibold text-foreground">{er.patientName}</p>
                <p className="mt-1 text-xs text-default-600">{er.chiefComplaint}</p>
              </div>
              <div className="rounded-lg bg-default-50 p-2.5 text-xs">
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <Activity className="h-3.5 w-3.5 text-primary" />
                  {er.vitalsSummary}
                </p>
                <p className="mt-1 text-default-500">
                  {er.assignedDoctor} · Arrived {er.arrivedAgo}
                </p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Register Emergency Triage</ModalHeader>
          <ModalBody className="space-y-3">
            <Input
              isRequired
              label="Patient Name / Identifier"
              placeholder="e.g. Walk-in Female (~35y)"
              value={form.patientName}
              onValueChange={(v) => setForm((f) => ({ ...f, patientName: v }))}
            />
            <Input
              isRequired
              label="Presenting Complaint"
              placeholder="e.g. Severe abdominal pain"
              value={form.chiefComplaint}
              onValueChange={(v) => setForm((f) => ({ ...f, chiefComplaint: v }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Triage Acuity"
                selectedKeys={[form.triageLevel]}
                onSelectionChange={(keys) =>
                  setForm((f) => ({ ...f, triageLevel: Array.from(keys)[0] as EmergencyCase["triageLevel"] }))
                }
              >
                <SelectItem key="Critical">Critical (Red)</SelectItem>
                <SelectItem key="Urgent">Urgent (Yellow)</SelectItem>
                <SelectItem key="Observation">Observation (Green)</SelectItem>
              </Select>
              <Input
                label="ER Bay"
                value={form.bay}
                onValueChange={(v) => setForm((f) => ({ ...f, bay: v }))}
              />
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="danger" onPress={handleAddCase}>
              Log Emergency Case
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
