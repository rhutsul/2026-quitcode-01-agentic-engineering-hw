"use client";

import {
  PButtonPure,
  PSelect,
  PSelectOption,
  PTable,
  PTableBody,
  PTableCell,
  PTableHead,
  PTableHeadCell,
  PTableHeadRow,
  PTableRow,
  PTag,
  type SelectChangeEventDetail,
} from "@porsche-design-system/components-react";
import { getSeverity, isStatus, STATUSES, type Status, type Ticket } from "@/lib/tickets";

type Props = {
  tickets: Ticket[];
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: Status) => void;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function TicketTable({ tickets, onDelete, onStatusChange }: Props) {
  return (
    <PTable caption="Fiber service tickets">
      <PTableHead>
        <PTableHeadRow>
          <PTableHeadCell>Customer</PTableHeadCell>
          <PTableHeadCell>Address</PTableHeadCell>
          <PTableHeadCell>Issue</PTableHeadCell>
          <PTableHeadCell>Priority</PTableHeadCell>
          <PTableHeadCell>Severity</PTableHeadCell>
          <PTableHeadCell>Status</PTableHeadCell>
          <PTableHeadCell>Created</PTableHeadCell>
          <PTableHeadCell>Actions</PTableHeadCell>
        </PTableHeadRow>
      </PTableHead>
      <PTableBody>
        {tickets.map((ticket) => {
          const severity = getSeverity(ticket);
          return (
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
                <PTag variant={severity === "Critical" ? "error" : "secondary"}>
                  {severity}
                </PTag>
              </PTableCell>
              <PTableCell>
                <PSelect
                  name={`status-${ticket.id}`}
                  label={`Status of ticket for ${ticket.customer}`}
                  hideLabel
                  compact
                  value={ticket.status}
                  onChange={(event: CustomEvent<SelectChangeEventDetail>) => {
                    const value = event.detail.value;
                    if (isStatus(value)) onStatusChange(ticket.id, value);
                  }}
                >
                  {STATUSES.map((status) => (
                    <PSelectOption key={status} value={status}>
                      {status}
                    </PSelectOption>
                  ))}
                </PSelect>
              </PTableCell>
              <PTableCell>
                {ticket.createdAt === null ? "—" : dateFormat.format(ticket.createdAt)}
              </PTableCell>
              <PTableCell>
                <PButtonPure
                  type="button"
                  icon="delete"
                  hideLabel
                  onClick={() => onDelete(ticket.id)}
                >
                  {`Delete ticket for ${ticket.customer}`}
                </PButtonPure>
              </PTableCell>
            </PTableRow>
          );
        })}
      </PTableBody>
    </PTable>
  );
}
