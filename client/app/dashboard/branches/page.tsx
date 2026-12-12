"use client";

import React from "react";
import { Button, Card, CardBody, Progress } from "@heroui/react";
import { BedDouble, Building2, CheckCircle2, GitBranch, MapPin } from "lucide-react";
import toast from "react-hot-toast";

import { MetricCard, PageHeader, StatusBadge } from "@/components/ui";
import { saasActions, useSaasStore } from "@/lib/saasStore";

export default function BranchesPage() {
  const store = useSaasStore();
  const totalBeds = store.branches.reduce((acc, b) => acc + b.bedsTotal, 0);
  const occupiedBeds = store.branches.reduce((acc, b) => acc + b.bedsOccupied, 0);
  const activeCount = store.branches.filter((b) => b.status === "Active").length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={`${store.branches.length} branches`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Branch Management" },
        ]}
        subtitle="Multi-branch facility directory, inpatient bed capacity, and active workspace switching."
        title="Branch Management"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={<GitBranch size={16} />}
          label="Network Branches"
          subtitle={`${activeCount} currently active`}
          tone="primary"
          value={store.branches.length}
        />
        <MetricCard
          icon={<BedDouble size={16} />}
          label="Total Bed Capacity"
          subtitle="Across all campuses"
          tone="default"
          value={totalBeds}
        />
        <MetricCard
          icon={<Building2 size={16} />}
          label="Occupied Beds"
          subtitle={`${Math.round((occupiedBeds / Math.max(1, totalBeds)) * 100)}% network utilization`}
          tone="warning"
          value={occupiedBeds}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {store.branches.map((branch) => {
          const isCurrent = branch.id === store.currentBranchId;
          const utilPct = Math.round((branch.bedsOccupied / Math.max(1, branch.bedsTotal)) * 100);

          return (
            <Card
              key={branch.id}
              className={`border shadow-none ${
                isCurrent ? "border-primary bg-primary/5" : "border-default-200"
              }`}
            >
              <CardBody className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-[11px] font-semibold">
                      {branch.code}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-foreground">{branch.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-default-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {branch.city}
                    </p>
                  </div>
                  <StatusBadge status={branch.status} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-default-500">Inpatient Bed Occupancy</span>
                    <span className="font-semibold text-foreground">
                      {branch.bedsOccupied}/{branch.bedsTotal} ({utilPct}%)
                    </span>
                  </div>
                  <Progress color={utilPct > 85 ? "danger" : "primary"} size="sm" value={utilPct} />
                </div>

                <Button
                  className="w-full"
                  color={isCurrent ? "success" : "primary"}
                  isDisabled={isCurrent}
                  size="sm"
                  startContent={isCurrent ? <CheckCircle2 className="h-4 w-4" /> : undefined}
                  variant={isCurrent ? "flat" : "solid"}
                  onPress={() => {
                    saasActions.switchBranch(branch.id);
                    toast.success(`Switched workspace to ${branch.name}`);
                  }}
                >
                  {isCurrent ? "Active Workspace Branch" : "Switch to Branch"}
                </Button>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
