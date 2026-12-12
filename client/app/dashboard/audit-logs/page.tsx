"use client";

import React, { useMemo, useState } from "react";
import {
  Card,
  CardBody,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/react";
import { ScrollText, ShieldCheck } from "lucide-react";

import { FilterDropdown, MetricCard, PageHeader, SearchInput } from "@/components/ui";
import { useSaasStore } from "@/lib/saasStore";

export default function AuditLogsPage() {
  const store = useSaasStore();
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("ALL");

  const entities = useMemo(
    () => Array.from(new Set(store.auditLogs.map((l) => l.entity))),
    [store.auditLogs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return store.auditLogs.filter((l) => {
      const matchesQ =
        !q ||
        l.actor.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q);
      const matchesEntity = entityFilter === "ALL" || l.entity === entityFilter;

      return matchesQ && matchesEntity;
    });
  }, [store.auditLogs, search, entityFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={`${filtered.length} events`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Audit Logs" },
        ]}
        subtitle="Immutable compliance and clinical workspace activity trail."
        title="System Audit Logs"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <MetricCard
          icon={<ScrollText size={16} />}
          label="Recorded Events"
          subtitle="Current session & demo trail"
          tone="primary"
          value={store.auditLogs.length}
        />
        <MetricCard
          icon={<ShieldCheck size={16} />}
          label="Audited Entities"
          subtitle="Patients, OPD, Appointments, Branches"
          tone="success"
          value={entities.length}
        />
      </div>

      <Card className="border border-default-200 shadow-none">
        <CardBody className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput
            className="w-full sm:w-80"
            placeholder="Search actor, action, or detail..."
            value={search}
            onValueChange={setSearch}
          />
          <FilterDropdown
            label="Entity"
            options={[
              { value: "ALL", label: "All Entities" },
              ...entities.map((e) => ({ value: e, label: e })),
            ]}
            value={entityFilter}
            onChange={setEntityFilter}
          />
        </CardBody>
      </Card>

      <Card className="border border-default-200 shadow-none">
        <CardBody className="p-0">
          <Table aria-label="System audit logs" removeWrapper>
            <TableHeader>
              <TableColumn>TIMESTAMP</TableColumn>
              <TableColumn>ACTOR</TableColumn>
              <TableColumn>ACTION</TableColumn>
              <TableColumn>ENTITY</TableColumn>
              <TableColumn>DETAIL</TableColumn>
            </TableHeader>
            <TableBody>
              {filtered.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <span className="font-mono text-xs text-default-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-foreground">{log.actor}</span>
                  </TableCell>
                  <TableCell>
                    <span className="rounded bg-default-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                      {log.action}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-default-600">{log.entity}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-default-700">{log.detail}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>
    </div>
  );
}
