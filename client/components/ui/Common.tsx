"use client";

import React from "react";
import { Input, Select, SelectItem, Skeleton } from "@heroui/react";
import { Search } from "lucide-react";

export function SearchInput({
  value,
  onValueChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onValueChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Input
      isClearable
      aria-label={placeholder}
      className={className}
      placeholder={placeholder}
      size="sm"
      startContent={<Search size={15} className="text-foreground-400" />}
      value={value}
      variant="bordered"
      onClear={() => onValueChange("")}
      onValueChange={onValueChange}
    />
  );
}

export function FilterDropdown({
  label,
  value,
  options,
  onChange,
  className = "w-44",
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
  className?: string;
}) {
  return (
    <Select
      aria-label={label}
      className={className}
      placeholder={label}
      selectedKeys={value ? [value] : []}
      size="sm"
      variant="bordered"
      onSelectionChange={(keys) => {
        const next = Array.from(keys)[0];

        onChange(next ? String(next) : "");
      }}
    >
      {options.map((opt) => (
        <SelectItem key={opt.value}>{opt.label}</SelectItem>
      ))}
    </Select>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-divider bg-content1 px-6 py-12 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-lg bg-default-100 text-foreground-400">
        {icon}
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-foreground-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <Skeleton key={idx} className="h-12 w-full rounded-lg" />
      ))}
    </div>
  );
}
