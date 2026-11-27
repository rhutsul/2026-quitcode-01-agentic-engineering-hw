"use client";

import { PTag } from "@porsche-design-system/components-react";
import type { TicketSummary } from "@/lib/tickets";
import styles from "./TicketStats.module.css";

export function TicketStats({ summary }: { summary: TicketSummary }) {
  return (
    <ul className={styles.stats} aria-label="Ticket summary">
      <li>
        <PTag variant={summary.criticalUnresolved > 0 ? "error" : "secondary"}>
          {`Critical, unresolved: ${summary.criticalUnresolved}`}
        </PTag>
      </li>
      <li>
        <PTag variant="secondary">{`Open: ${summary.open}`}</PTag>
      </li>
      <li>
        <PTag variant="warning">{`In progress: ${summary.inProgress}`}</PTag>
      </li>
      <li>
        <PTag variant="success">{`Resolved: ${summary.resolved}`}</PTag>
      </li>
      <li>
        <PTag variant="secondary">{`Total: ${summary.total}`}</PTag>
      </li>
    </ul>
  );
}
