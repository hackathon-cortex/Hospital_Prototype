"use client";

import React from "react";
import { Card, CardBody, CardHeader, Progress } from "@heroui/react";
import { Activity, AlertTriangle, HeartPulse } from "lucide-react";

import { MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { useSaasStore } from "@/lib/saasStore";

export default function IcuPage() {
  const store = useSaasStore();
  const icuPatients = store.admissions.filter((a) => a.status === "ICU");

  return (
    <div className="space-y-6">
      <PageHeader
        badge={`${icuPatients.length} critical beds occupied`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "ICU Monitoring" },
        ]}
        subtitle="Real-time intensive care bed occupancy, ventilator readiness, and patient stability telemetry (Demo Data)."
        title="Intensive Care Unit (ICU)"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={<HeartPulse size={16} />}
          label="Active ICU Patients"
          subtitle="Continuous telemetry"
          tone="danger"
          value={icuPatients.length}
        />
        <MetricCard
          icon={<Activity size={16} />}
          label="Ventilators Available"
          subtitle="4 of 6 bays standby"
          tone="primary"
          value={4}
        />
        <MetricCard
          icon={<AlertTriangle size={16} />}
          label="ICU Utilization"
          subtitle="Target threshold < 85%"
          tone="warning"
          value="82%"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {icuPatients.map((adm) => {
          const pat = store.patients.find((p) => p.id === adm.patientId);
          const doc = store.doctors.find((d) => d.id === adm.doctorId);

          return (
            <Card key={adm.id} className="border border-danger/30 shadow-none">
              <CardHeader className="flex items-center justify-between border-b border-default-100 px-5 py-3">
                <div>
                  <span className="font-mono text-xs font-bold text-danger">{adm.bed}</span>
                  <span className="ml-2 text-xs text-default-500">{adm.ward}</span>
                </div>
                <StatusBadge status="ICU" />
              </CardHeader>
              <CardBody className="space-y-3 p-5">
                <div>
                  <p className="text-base font-semibold text-foreground">
                    {pat ? `${pat.firstName} ${pat.lastName}` : adm.patientId} ({pat?.patientCode})
                  </p>
                  <p className="text-xs text-default-500">
                    Diagnosis: {adm.diagnosis} · Attending: {doc?.name}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-default-50 p-3 text-center text-xs">
                  <div>
                    <span className="text-default-400">HR</span>
                    <p className="font-mono text-sm font-bold text-success">88 bpm</p>
                  </div>
                  <div>
                    <span className="text-default-400">BP</span>
                    <p className="font-mono text-sm font-bold text-foreground">128/82</p>
                  </div>
                  <div>
                    <span className="text-default-400">SpO2</span>
                    <p className="font-mono text-sm font-bold text-primary">97%</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-default-500">
                    <span>Nursing Observation Compliance</span>
                    <span>96%</span>
                  </div>
                  <Progress color="success" size="sm" value={96} />
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
