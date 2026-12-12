"use client";

import React, { useState } from "react";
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
import { Plus, Scan } from "lucide-react";
import toast from "react-hot-toast";

import { MetricCard, PageHeader, SearchInput, StatusBadge } from "@/components/ui";
import { useSaasStore } from "@/lib/saasStore";
import { formatDate } from "@/lib/utils";

type ImagingOrder = {
  id: string;
  patientId: string;
  modality: "X-Ray" | "CT Scan" | "MRI" | "Ultrasound";
  study: string;
  orderedBy: string;
  date: string;
  status: "Completed" | "Processing" | "Scheduled";
  impression: string;
};

export default function RadiologyPage() {
  const store = useSaasStore();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [search, setSearch] = useState("");

  const [orders, setOrders] = useState<ImagingOrder[]>([
    {
      id: "rad-1",
      patientId: "pat-1",
      modality: "X-Ray",
      study: "Chest PA View",
      orderedBy: "Dr. Elena Vance",
      date: new Date().toISOString().slice(0, 10),
      status: "Completed",
      impression: "Clear lung fields. Normal cardiothoracic ratio.",
    },
    {
      id: "rad-2",
      patientId: "pat-5",
      modality: "MRI",
      study: "Right Knee MRI (Without Contrast)",
      orderedBy: "Dr. Arjun Verma",
      date: new Date().toISOString().slice(0, 10),
      status: "Processing",
      impression: "Pending radiologist final read.",
    },
    {
      id: "rad-3",
      patientId: "pat-2",
      modality: "CT Scan",
      study: "CT Brain (Plain)",
      orderedBy: "Dr. Rajesh Kulkarni",
      date: new Date().toISOString().slice(0, 10),
      status: "Completed",
      impression: "No acute intracranial hemorrhage or mass effect.",
    },
  ]);

  const [form, setForm] = useState({
    patientId: "",
    modality: "X-Ray" as ImagingOrder["modality"],
    study: "",
  });

  const filtered = orders.filter((o) => {
    const pat = store.patients.find((p) => p.id === o.patientId);
    const q = search.trim().toLowerCase();

    return (
      !q ||
      o.study.toLowerCase().includes(q) ||
      o.modality.toLowerCase().includes(q) ||
      (pat ? `${pat.firstName} ${pat.lastName}`.toLowerCase().includes(q) : false)
    );
  });

  const handleCreateOrder = () => {
    if (!form.patientId || !form.study.trim()) {
      toast.error("Select patient and study name.");

      return;
    }
    setOrders((prev) => [
      {
        id: `rad-${Date.now()}`,
        patientId: form.patientId,
        modality: form.modality,
        study: form.study.trim(),
        orderedBy: store.doctors[0]?.name ?? "Attending Physician",
        date: new Date().toISOString().slice(0, 10),
        status: "Scheduled",
        impression: "Awaiting imaging acquisition.",
      },
      ...prev,
    ]);
    onClose();
    toast.success("Radiology order created.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            color="primary"
            size="sm"
            startContent={<Plus className="h-4 w-4" />}
            onPress={() => {
              setForm({
                patientId: store.patients[0]?.id || "",
                modality: "X-Ray",
                study: "",
              });
              onOpen();
            }}
          >
            New Imaging Order
          </Button>
        }
        badge={`${orders.length} studies`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Radiology & Diagnostics" },
        ]}
        subtitle="Manage X-Ray, CT, MRI, and Ultrasound orders and diagnostic impressions (Demo Data)."
        title="Radiology & Imaging"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard icon={<Scan size={16} />} label="Total Studies" tone="primary" value={orders.length} />
        <MetricCard
          icon={<Scan size={16} />}
          label="Completed Reports"
          tone="success"
          value={orders.filter((o) => o.status === "Completed").length}
        />
        <MetricCard
          icon={<Scan size={16} />}
          label="Pending Read"
          tone="warning"
          value={orders.filter((o) => o.status !== "Completed").length}
        />
      </div>

      <Card className="border border-default-200 shadow-none">
        <CardBody className="p-4">
          <SearchInput
            className="max-w-sm"
            placeholder="Search study, modality, or patient..."
            value={search}
            onValueChange={setSearch}
          />
        </CardBody>
      </Card>

      <Card className="border border-default-200 shadow-none">
        <CardBody className="p-0">
          <Table aria-label="Radiology orders table" removeWrapper>
            <TableHeader>
              <TableColumn>PATIENT</TableColumn>
              <TableColumn>MODALITY & STUDY</TableColumn>
              <TableColumn>ORDERED BY</TableColumn>
              <TableColumn>DATE</TableColumn>
              <TableColumn>IMPRESSION</TableColumn>
              <TableColumn>STATUS</TableColumn>
            </TableHeader>
            <TableBody>
              {filtered.map((ord) => {
                const pat = store.patients.find((p) => p.id === ord.patientId);

                return (
                  <TableRow key={ord.id}>
                    <TableCell>
                      <p className="text-sm font-semibold">
                        {pat ? `${pat.firstName} ${pat.lastName}` : ord.patientId}
                      </p>
                      <p className="font-mono text-[11px] text-default-400">{pat?.patientCode}</p>
                    </TableCell>
                    <TableCell>
                      <span className="rounded bg-default-100 px-2 py-0.5 text-[11px] font-semibold">
                        {ord.modality}
                      </span>
                      <p className="mt-1 text-sm font-medium">{ord.study}</p>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-default-600">{ord.orderedBy}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-default-500">{formatDate(ord.date)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-default-600">{ord.impression}</span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ord.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalContent>
          <ModalHeader>Order Diagnostic Imaging</ModalHeader>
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
              label="Modality"
              selectedKeys={[form.modality]}
              onSelectionChange={(keys) =>
                setForm((f) => ({ ...f, modality: Array.from(keys)[0] as ImagingOrder["modality"] }))
              }
            >
              <SelectItem key="X-Ray">X-Ray</SelectItem>
              <SelectItem key="CT Scan">CT Scan</SelectItem>
              <SelectItem key="MRI">MRI</SelectItem>
              <SelectItem key="Ultrasound">Ultrasound</SelectItem>
            </Select>
            <Input
              isRequired
              label="Study Description"
              placeholder="e.g. Chest PA View"
              value={form.study}
              onValueChange={(v) => setForm((f) => ({ ...f, study: v }))}
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={onClose}>
              Cancel
            </Button>
            <Button color="primary" onPress={handleCreateOrder}>
              Submit Order
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
