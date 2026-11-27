export type Priority = "Normal" | "High";
export type Severity = "Normal" | "Critical";
export type Status = "Open" | "In progress" | "Resolved";

export const PRIORITIES: readonly Priority[] = ["Normal", "High"];
export const STATUSES: readonly Status[] = ["Open", "In progress", "Resolved"];

export type Ticket = {
  id: string;
  customer: string;
  address: string;
  issue: string;
  priority: Priority;
  status: Status;
  // Epoch ms. null for tickets saved before this field existed: we do not
  // invent a creation time we never recorded.
  createdAt: number | null;
};

export type TicketDraft = Pick<Ticket, "customer" | "address" | "issue" | "priority">;

export type FieldName = "customer" | "address" | "issue";
export type FormErrors = Partial<Record<FieldName, string>>;

export const MIN_ISSUE_LENGTH = 10;

// "OOS" (out of service) must be a standalone word: a plain substring check
// turned "choose", "loose" or "goose" into Critical tickets.
const OUT_OF_SERVICE = /\b(?:oos|out[\s-]+of[\s-]+service)\b/i;

// Shown next to the form, so the rule is not hidden in code.
export const SEVERITY_RULE =
  'Severity is Critical when Priority is High, or when the issue says "OOS" or "out of service". Otherwise it is Normal.';

export const mentionsOutOfService = (issue: string): boolean =>
  OUT_OF_SERVICE.test(issue);

export const getSeverity = (ticket: Pick<Ticket, "priority" | "issue">): Severity =>
  ticket.priority === "High" || mentionsOutOfService(ticket.issue)
    ? "Critical"
    : "Normal";

export const validateField = (field: FieldName, value: string): string | undefined => {
  const trimmed = value.trim();
  switch (field) {
    case "customer":
      return trimmed ? undefined : "Customer is required.";
    case "address":
      return trimmed ? undefined : "Address is required.";
    case "issue":
      return trimmed.length >= MIN_ISSUE_LENGTH
        ? undefined
        : `Issue must be at least ${MIN_ISSUE_LENGTH} characters.`;
  }
};

export const validateDraft = (draft: TicketDraft): FormErrors => {
  const errors: FormErrors = {};
  for (const field of ["customer", "address", "issue"] as const) {
    const message = validateField(field, draft[field]);
    if (message) errors[field] = message;
  }
  return errors;
};

export const isPriority = (value: unknown): value is Priority =>
  PRIORITIES.includes(value as Priority);

export const isStatus = (value: unknown): value is Status =>
  STATUSES.includes(value as Status);

const isPlausibleTime = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= Date.UTC(2020, 0, 1) &&
  value <= Date.now() + 86_400_000;

// Turns a value parsed from localStorage into a Ticket, or null when it is not
// one. Tickets saved by the first version (no `status`, no `createdAt`) are
// still valid: they get status "Open" and an unknown creation time instead of
// being dropped. A present-but-wrong `status`/`createdAt` is rejected.
export const parseTicket = (value: unknown): Ticket | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const c = value as Record<string, unknown>;
  if (
    typeof c.id !== "string" ||
    typeof c.customer !== "string" ||
    typeof c.address !== "string" ||
    typeof c.issue !== "string" ||
    !isPriority(c.priority)
  ) {
    return null;
  }
  if (c.status !== undefined && !isStatus(c.status)) return null;
  if (c.createdAt !== undefined && c.createdAt !== null && !isPlausibleTime(c.createdAt)) {
    return null;
  }
  return {
    id: c.id,
    customer: c.customer,
    address: c.address,
    issue: c.issue,
    priority: c.priority,
    status: c.status ?? "Open",
    createdAt: (c.createdAt as number | null | undefined) ?? null,
  };
};

export const createTicket = (draft: TicketDraft, id: string, now: number): Ticket => ({
  id,
  customer: draft.customer.trim(),
  address: draft.address.trim(),
  issue: draft.issue.trim(),
  priority: draft.priority,
  status: "Open",
  createdAt: now,
});

export type StatusFilter = Status | "All" | "Active";
export type SeverityFilter = Severity | "All";

export type TicketQuery = {
  search: string;
  status: StatusFilter;
  severity: SeverityFilter;
};

export const DEFAULT_QUERY: TicketQuery = { search: "", status: "Active", severity: "All" };

const matchesStatus = (status: Status, filter: StatusFilter): boolean =>
  filter === "All" ? true : filter === "Active" ? status !== "Resolved" : status === filter;

// Filters by status, severity and a case-insensitive text search over
// customer, address and issue, then sorts: unresolved before resolved,
// Critical before Normal, newest first (unknown dates last).
export const queryTickets = (tickets: readonly Ticket[], query: TicketQuery): Ticket[] => {
  const needle = query.search.trim().toLowerCase();
  return tickets
    .filter((t) => matchesStatus(t.status, query.status))
    .filter((t) => query.severity === "All" || getSeverity(t) === query.severity)
    .filter(
      (t) =>
        !needle ||
        [t.customer, t.address, t.issue].some((field) => field.toLowerCase().includes(needle)),
    )
    .map((t, index) => ({ t, index }))
    .sort((a, b) => {
      const resolved = Number(a.t.status === "Resolved") - Number(b.t.status === "Resolved");
      if (resolved) return resolved;
      const critical =
        Number(getSeverity(b.t) === "Critical") - Number(getSeverity(a.t) === "Critical");
      if (critical) return critical;
      const ta = a.t.createdAt;
      const tb = b.t.createdAt;
      if (ta !== tb) {
        if (ta === null) return 1;
        if (tb === null) return -1;
        return tb - ta;
      }
      return a.index - b.index;
    })
    .map(({ t }) => t);
};

export type TicketSummary = {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  criticalUnresolved: number;
};

export const summarize = (tickets: readonly Ticket[]): TicketSummary => ({
  total: tickets.length,
  open: tickets.filter((t) => t.status === "Open").length,
  inProgress: tickets.filter((t) => t.status === "In progress").length,
  resolved: tickets.filter((t) => t.status === "Resolved").length,
  criticalUnresolved: tickets.filter(
    (t) => t.status !== "Resolved" && getSeverity(t) === "Critical",
  ).length,
});

export const setStatus = (tickets: readonly Ticket[], id: string, status: Status): Ticket[] =>
  tickets.map((t) => (t.id === id ? { ...t, status } : t));
