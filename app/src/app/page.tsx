"use client";

import { useState, type FormEvent } from "react";
import {
  PButton,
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

const getSeverity = (ticket: Ticket): Severity =>
  ticket.priority === "High" || ticket.issue.toLowerCase().includes("oos")
    ? "Critical"
    : "Normal";

export default function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const ticket: Ticket = {
      id: crypto.randomUUID(),
      customer: String(data.get("customer") ?? "").trim(),
      address: String(data.get("address") ?? "").trim(),
      issue: String(data.get("issue") ?? "").trim(),
      priority: (data.get("priority") as Priority) || "Normal",
    };

    setTickets((prev) => [...prev, ticket]);
    form.reset();
  };

  return (
    <main className={styles.page}>
      <div className={styles.intro}>
        <PHeading tag="h1" size="xl">
          Fiber Ticket Desk
        </PHeading>
        <PText color="contrast-medium">Fiber service ticket management</PText>
      </div>

      <section className={styles.section}>
        <PHeading tag="h2" size="md">
          Create ticket
        </PHeading>
        <form className={styles.form} onSubmit={handleSubmit}>
          <PInputText name="customer" label="Customer" required />
          <PInputText name="address" label="Address" required />
          <PTextarea name="issue" label="Issue" rows={4} required />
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

      <section className={styles.section}>
        <PHeading tag="h2" size="md">
          Tickets
        </PHeading>
        {tickets.length === 0 ? (
          <div className={styles.empty}>
            <PText color="contrast-medium">
              No tickets yet. Create the first one above.
            </PText>
          </div>
        ) : (
          <PTable caption="Fiber service tickets">
            <PTableHead>
              <PTableHeadRow>
                <PTableHeadCell>Customer</PTableHeadCell>
                <PTableHeadCell>Address</PTableHeadCell>
                <PTableHeadCell>Issue</PTableHeadCell>
                <PTableHeadCell>Priority</PTableHeadCell>
                <PTableHeadCell>Severity</PTableHeadCell>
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
                </PTableRow>
              ))}
            </PTableBody>
          </PTable>
        )}
      </section>
    </main>
  );
}
