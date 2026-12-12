"use client";

import React from "react";
import { Card, CardBody, Skeleton } from "@heroui/react";
import { Delta, Sparkline, TONE, type Tone } from "@/components/charts";

export function MetricCard({
  label,
  value,
  subtitle,
  icon,
  delta,
  series,
  tone = "primary",
  loading = false,
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  icon: React.ReactNode;
  delta?: { current: number; previous: number } | null;
  series?: number[];
  tone?: Tone;
  loading?: boolean;
  onClick?: () => void;
}) {
  return (
    <Card
      isPressable={Boolean(onClick)}
      onPress={onClick}
      className="w-full border border-divider bg-content1 shadow-none transition-colors hover:bg-default-50/70"
    >
      <CardBody className="gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-foreground-500">{label}</span>
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-default-100 text-foreground-500">
            {icon}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <div className="truncate text-2xl font-semibold tabular-nums text-foreground">
            {loading ? <Skeleton className="h-8 w-20 rounded-md" /> : value}
          </div>
          {!loading && delta && <Delta current={delta.current} previous={delta.previous} />}
        </div>
        {series && series.length > 1 && <Sparkline className={TONE[tone].text} data={series} />}
        {subtitle && <p className="text-xs text-foreground-500">{subtitle}</p>}
      </CardBody>
    </Card>
  );
}
