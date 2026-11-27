import { describe, expect, it } from "vitest";
import {
  createTicket,
  DEFAULT_QUERY,
  getSeverity,
  parseTicket,
  queryTickets,
  setStatus,
  summarize,
  validateDraft,
  validateField,
  type Ticket,
} from "./tickets";

const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);

const ticket = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: "t1",
  customer: "Olena",
  address: "Lviv, Shevchenka 1",
  issue: "Slow connection in the evening",
  priority: "Normal",
  status: "Open",
  createdAt: NOW,
  ...overrides,
});

describe("getSeverity", () => {
  // Review finding: `includes("oos")` marked these as Critical.
  it.each(["Customer wants to choose a new plan", "Loose connector at the box", "Goose damaged the cable", "Loos family moved"])(
    "is Normal for %j (oos inside another word)",
    (issue) => {
      expect(getSeverity({ priority: "Normal", issue })).toBe("Normal");
    },
  );

  it.each(["Line is OOS since morning", "oos", "OOS.", "Router out of service", "Router out-of-service"])(
    "is Critical for %j",
    (issue) => {
      expect(getSeverity({ priority: "Normal", issue })).toBe("Critical");
    },
  );

  it("is Critical for High priority regardless of text", () => {
    expect(getSeverity({ priority: "High", issue: "Customer wants to choose a plan" })).toBe("Critical");
  });
});

describe("validation", () => {
  it("rejects empty customer/address and short issue", () => {
    expect(validateDraft({ customer: " ", address: "", issue: "too short", priority: "Normal" })).toEqual({
      customer: "Customer is required.",
      address: "Address is required.",
      issue: "Issue must be at least 10 characters.",
    });
  });

  it("clears a field error as soon as the value becomes valid", () => {
    expect(validateField("issue", "123456789")).toBeDefined();
    expect(validateField("issue", "1234567890")).toBeUndefined();
  });
});

describe("createTicket", () => {
  it("keeps the chosen priority and trims text", () => {
    // Review finding: the radio group was hard-coded to "Normal".
    const created = createTicket(
      { customer: " Olena ", address: " Lviv ", issue: " No signal at all ", priority: "High" },
      "id-1",
      NOW,
    );
    expect(created).toEqual({
      id: "id-1",
      customer: "Olena",
      address: "Lviv",
      issue: "No signal at all",
      priority: "High",
      status: "Open",
      createdAt: NOW,
    });
  });
});

describe("parseTicket", () => {
  it("migrates a ticket saved by the first version (no status, no createdAt)", () => {
    const legacy = { id: "a", customer: "c", address: "a", issue: "issue text", priority: "High" };
    expect(parseTicket(legacy)).toEqual({ ...legacy, status: "Open", createdAt: null });
  });

  it.each([
    ["null", null],
    ["array", []],
    ["missing issue", { id: "a", customer: "c", address: "a", priority: "Normal" }],
    ["unknown priority", { id: "a", customer: "c", address: "a", issue: "x", priority: "Urgent" }],
    ["unknown status", { id: "a", customer: "c", address: "a", issue: "x", priority: "Normal", status: "Done" }],
    ["createdAt in 1970", { id: "a", customer: "c", address: "a", issue: "x", priority: "Normal", createdAt: 0 }],
    ["createdAt as string", { id: "a", customer: "c", address: "a", issue: "x", priority: "Normal", createdAt: "2026" }],
  ])("rejects %s", (_label, value) => {
    expect(parseTicket(value)).toBeNull();
  });
});

describe("queryTickets", () => {
  const list: Ticket[] = [
    ticket({ id: "old-normal", createdAt: NOW - 3_000 }),
    ticket({ id: "new-normal", createdAt: NOW - 1_000 }),
    ticket({ id: "critical", issue: "Line is OOS", createdAt: NOW - 5_000 }),
    ticket({ id: "resolved-critical", priority: "High", status: "Resolved", createdAt: NOW }),
    ticket({ id: "legacy", createdAt: null }),
    ticket({ id: "in-progress", status: "In progress", customer: "Taras", createdAt: NOW - 2_000 }),
  ];
  const ids = (q: Partial<typeof DEFAULT_QUERY>) =>
    queryTickets(list, { ...DEFAULT_QUERY, ...q }).map((t) => t.id);

  it("by default hides resolved and sorts Critical first, then newest, unknown dates last", () => {
    expect(ids({})).toEqual(["critical", "new-normal", "in-progress", "old-normal", "legacy"]);
  });

  it("'All' puts resolved tickets after the unresolved ones", () => {
    expect(ids({ status: "All" }).at(-1)).toBe("resolved-critical");
  });

  it("filters by exact status and by severity", () => {
    expect(ids({ status: "In progress" })).toEqual(["in-progress"]);
    expect(ids({ status: "All", severity: "Critical" })).toEqual(["critical", "resolved-critical"]);
  });

  it("searches customer, address and issue case-insensitively", () => {
    expect(ids({ search: "  taras " })).toEqual(["in-progress"]);
    expect(ids({ search: "oos" })).toEqual(["critical"]);
    expect(ids({ search: "LVIV" })).toHaveLength(5);
  });

  it("does not mutate the input", () => {
    const copy = structuredClone(list);
    queryTickets(list, { ...DEFAULT_QUERY, status: "All" });
    expect(list).toEqual(copy);
  });
});

describe("summarize / setStatus", () => {
  it("counts by status and unresolved critical", () => {
    const list = [
      ticket({ id: "1", priority: "High" }),
      ticket({ id: "2", priority: "High", status: "Resolved" }),
      ticket({ id: "3", status: "In progress", issue: "Router out of service" }),
      ticket({ id: "4" }),
    ];
    expect(summarize(list)).toEqual({ total: 4, open: 2, inProgress: 1, resolved: 1, criticalUnresolved: 2 });
  });

  it("changes status of one ticket only", () => {
    const list = [ticket({ id: "1" }), ticket({ id: "2" })];
    expect(setStatus(list, "2", "Resolved").map((t) => t.status)).toEqual(["Open", "Resolved"]);
    expect(list[1].status).toBe("Open");
  });
});
