"use client";

import {
  PInputSearch,
  PSelect,
  PSelectOption,
  type InputSearchInputEventDetail,
  type SelectChangeEventDetail,
} from "@porsche-design-system/components-react";
import {
  STATUSES,
  type SeverityFilter,
  type StatusFilter,
  type TicketQuery,
} from "@/lib/tickets";
import styles from "./TicketFilters.module.css";

const STATUS_FILTERS: readonly StatusFilter[] = ["Active", "All", ...STATUSES];
const SEVERITY_FILTERS: readonly SeverityFilter[] = ["All", "Critical", "Normal"];

const STATUS_LABELS: Record<StatusFilter, string> = {
  Active: "Active (not resolved)",
  All: "All",
  Open: "Open",
  "In progress": "In progress",
  Resolved: "Resolved",
};

type Props = {
  query: TicketQuery;
  onChange: (query: TicketQuery) => void;
};

export function TicketFilters({ query, onChange }: Props) {
  return (
    <div className={styles.filters} role="search">
      <PInputSearch
        name="search"
        label="Search"
        description="Customer, address or issue"
        clear
        value={query.search}
        onInput={(event: CustomEvent<InputSearchInputEventDetail>) =>
          onChange({
            ...query,
            search: (event.target as HTMLElement & { value: string }).value ?? "",
          })
        }
      />
      <PSelect
        name="statusFilter"
        label="Status"
        value={query.status}
        onChange={(event: CustomEvent<SelectChangeEventDetail>) => {
          const value = event.detail.value;
          if (STATUS_FILTERS.includes(value as StatusFilter)) {
            onChange({ ...query, status: value as StatusFilter });
          }
        }}
      >
        {STATUS_FILTERS.map((status) => (
          <PSelectOption key={status} value={status}>
            {STATUS_LABELS[status]}
          </PSelectOption>
        ))}
      </PSelect>
      <PSelect
        name="severityFilter"
        label="Severity"
        value={query.severity}
        onChange={(event: CustomEvent<SelectChangeEventDetail>) => {
          const value = event.detail.value;
          if (SEVERITY_FILTERS.includes(value as SeverityFilter)) {
            onChange({ ...query, severity: value as SeverityFilter });
          }
        }}
      >
        {SEVERITY_FILTERS.map((severity) => (
          <PSelectOption key={severity} value={severity}>
            {severity}
          </PSelectOption>
        ))}
      </PSelect>
    </div>
  );
}
