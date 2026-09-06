"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  PButton,
  PButtonPure,
  PDivider,
  PHeading,
  PInputText,
  PRadioGroup,
  PRadioGroupOption,
  PTable,
  PTableBody,
  PTableCell,
  PTableHead,
  PTableHeadCell,
  PTableHeadRow,
  PTableRow,
  PTag,
  PText,
  PTextarea,
} from "@porsche-design-system/components-react";
import styles from "./page.module.css";

type Priority = "Normal" | "High";
type Severity = "Normal" | "Critical";

type Ticket = {
  id: string;
  customer: string;
  address: string;
  issue: string;
  priority: Priority;
};

const ISSUE_MIN_LENGTH = 10;

type FieldErrors = Partial<Record<"customer" | "address" | "issue", string>>;

const getSeverity = (ticket: Ticket): Severity =>
  ticket.priority === "High" || ticket.issue.toLowerCase().includes("oos")
    ? "Critical"
    : "Normal";

const STORAGE_KEY = "fiber-ticket-desk.tickets";

export default function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Load persisted tickets once the component has mounted in the browser.
  // Reading localStorage during the initial render would differ from the
  // server-rendered markup, so this intentionally runs client-side, after
  // mount, as a one-time sync from an external store (not a render-time read).
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage; reading it during render would break SSR
      if (stored) setTickets(JSON.parse(stored) as Ticket[]);
    } catch {
      // Ignore malformed or inaccessible storage and start with an empty list.
    }
    setIsHydrated(true);
  }, []);

  // Persist tickets on every change, but only after the initial load above
  // has run, so we don't overwrite stored data with the empty initial state.
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    } catch {
      // Ignore storage write failures (e.g. quota exceeded, private mode).
    }
  }, [tickets, isHydrated]);

  const handleClearAll = () => {
    setTickets([]);
  };

  const handleDelete = (id: string) => {
    setTickets((prev) => prev.filter((ticket) => ticket.id !== id));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const customer = String(data.get("customer") ?? "").trim();
    const address = String(data.get("address") ?? "").trim();
    const issue = String(data.get("issue") ?? "").trim();
    const priority = (data.get("priority") as Priority) || "Normal";

    const nextErrors: FieldErrors = {};
    if (!customer) nextErrors.customer = "Customer is required.";
    if (!address) nextErrors.address = "Address is required.";
    if (issue.length < ISSUE_MIN_LENGTH) {
      nextErrors.issue = `Issue must be at least ${ISSUE_MIN_LENGTH} characters.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const ticket: Ticket = {
      id: crypto.randomUUID(),
      customer,
      address,
      issue,
      priority,
    };

    setTickets((prev) => [...prev, ticket]);
    form.reset();
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <PHeading tag="h1" size="2xl" weight="bold">
          Fiber Ticket Desk
        </PHeading>
        <PText color="contrast-medium" size="md">
          Fiber service ticket management
        </PText>
      </div>

      <PDivider />

      <section className={styles.section}>
        <PHeading tag="h2" size="md">
          Create ticket
        </PHeading>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.formGrid}>
            <PInputText
              name="customer"
              label="Customer"
              required
              state={errors.customer ? "error" : "none"}
              message={errors.customer}
              onInput={() => clearFieldError("customer")}
            />
            <PInputText
              name="address"
              label="Address"
              required
              state={errors.address ? "error" : "none"}
              message={errors.address}
              onInput={() => clearFieldError("address")}
            />
          </div>
          <PTextarea
            name="issue"
            label="Issue"
            rows={4}
            required
            state={errors.issue ? "error" : "none"}
            message={errors.issue}
            onInput={() => clearFieldError("issue")}
          />
          <PRadioGroup
            name="priority"
            label="Priority"
            direction="row"
            value="Normal"
          >
            <PRadioGroupOption value="Normal" label="Normal" />
            <PRadioGroupOption value="High" label="High" />
          </PRadioGroup>
          <PButton type="submit">Create ticket</PButton>
        </form>
      </section>

      <PDivider />

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <PHeading tag="h2" size="md">
            Tickets
          </PHeading>
          {tickets.length > 0 && (
            <PButton type="button" variant="secondary" onClick={handleClearAll}>
              Clear all
            </PButton>
          )}
        </div>
        {tickets.length === 0 ? (
          <div className={styles.empty}>
            <PText color="contrast-medium">
              No tickets yet. Create the first one above.
            </PText>
          </div>
        ) : (
          <PTable caption="Fiber service tickets" className={styles.table}>
            <PTableHead>
              <PTableHeadRow>
                <PTableHeadCell>Customer</PTableHeadCell>
                <PTableHeadCell>Address</PTableHeadCell>
                <PTableHeadCell>Issue</PTableHeadCell>
                <PTableHeadCell>Priority</PTableHeadCell>
                <PTableHeadCell>Severity</PTableHeadCell>
                <PTableHeadCell>Actions</PTableHeadCell>
              </PTableHeadRow>
            </PTableHead>
            <PTableBody>
              {tickets.map((ticket) => (
                <PTableRow key={ticket.id}>
                  <PTableCell>{ticket.customer}</PTableCell>
                  <PTableCell>{ticket.address}</PTableCell>
                  <PTableCell multiline>{ticket.issue}</PTableCell>
                  <PTableCell>
                    <PTag variant={ticket.priority === "High" ? "warning" : "secondary"}>
                      {ticket.priority}
                    </PTag>
                  </PTableCell>
                  <PTableCell>
                    <PTag variant={getSeverity(ticket) === "Critical" ? "error" : "secondary"}>
                      {getSeverity(ticket)}
                    </PTag>
                  </PTableCell>
                  <PTableCell>
                    <PButtonPure
                      type="button"
                      icon="delete"
                      hideLabel
                      onClick={() => handleDelete(ticket.id)}
                    >
                      {`Delete ticket for ${ticket.customer}`}
                    </PButtonPure>
                  </PTableCell>
                </PTableRow>
              ))}
            </PTableBody>
          </PTable>
        )}
      </section>
    </main>
  );
}
