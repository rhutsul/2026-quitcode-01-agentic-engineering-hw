"use client";

import { useEffect, useMemo, useState } from "react";
import {
  PButton,
  PDivider,
  PHeading,
  PInlineNotification,
  PText,
} from "@porsche-design-system/components-react";
import { ClearAllDialog } from "@/components/ClearAllDialog";
import { TicketFilters } from "@/components/TicketFilters";
import { TicketForm } from "@/components/TicketForm";
import { TicketStats } from "@/components/TicketStats";
import { TicketTable } from "@/components/TicketTable";
import { BACKUP_KEY, loadTickets, saveTickets } from "@/lib/storage";
import {
  createTicket,
  DEFAULT_QUERY,
  queryTickets,
  setStatus,
  summarize,
  type Status,
  type Ticket,
  type TicketDraft,
  type TicketQuery,
} from "@/lib/tickets";
import styles from "./page.module.css";

type LoadNotice = { skipped: number; backedUp: boolean };

export default function Home() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadNotice, setLoadNotice] = useState<LoadNotice | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // Last list removed by "Clear all", kept in memory so it can be undone.
  const [cleared, setCleared] = useState<Ticket[] | null>(null);
  const [query, setQuery] = useState<TicketQuery>(DEFAULT_QUERY);

  // Load persisted tickets once the component has mounted in the browser.
  // Reading localStorage during the initial render would differ from the
  // server-rendered markup. Nothing is written back here: storage changes
  // only on a user action, so a record we could not read is never
  // overwritten just by opening the page.
  useEffect(() => {
    const result = loadTickets(window.localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage; reading it during render would break SSR
    setTickets(result.tickets);
    if (result.skipped > 0) {
      setLoadNotice({ skipped: result.skipped, backedUp: result.backedUp });
    }
  }, []);

  // Every user action goes through here: state and storage change together.
  const commit = (next: Ticket[]) => {
    setTickets(next);
    saveTickets(window.localStorage, next);
  };

  const handleCreate = (draft: TicketDraft) => {
    commit([...tickets, createTicket(draft, crypto.randomUUID(), Date.now())]);
    setCleared(null);
  };

  const handleDelete = (id: string) => {
    commit(tickets.filter((ticket) => ticket.id !== id));
  };

  const handleStatusChange = (id: string, status: Status) => {
    commit(setStatus(tickets, id, status));
  };

  const handleConfirmClear = () => {
    setCleared(tickets);
    commit([]);
    setConfirmClear(false);
  };

  const handleUndoClear = () => {
    if (!cleared) return;
    commit(cleared);
    setCleared(null);
  };

  const summary = useMemo(() => summarize(tickets), [tickets]);
  const visible = useMemo(() => queryTickets(tickets, query), [tickets, query]);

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

      {loadNotice && (
        <PInlineNotification
          state="warning"
          heading="Some saved tickets could not be loaded"
          description={
            `${loadNotice.skipped} saved record(s) were damaged or duplicated and are not shown. ` +
            (loadNotice.backedUp
              ? `The original data is kept in localStorage under "${BACKUP_KEY}".`
              : "A backup copy could not be written, because browser storage is unavailable.")
          }
          dismissButton
          onDismiss={() => setLoadNotice(null)}
        />
      )}

      <PDivider />

      <section className={styles.section}>
        <PHeading tag="h2" size="md">
          Create ticket
        </PHeading>
        <TicketForm onCreate={handleCreate} />
      </section>

      <PDivider />

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <PHeading tag="h2" size="md">
            Tickets
          </PHeading>
          {tickets.length > 0 && (
            <PButton
              type="button"
              variant="secondary"
              aria={{ "aria-haspopup": "dialog" }}
              onClick={() => setConfirmClear(true)}
            >
              Clear all
            </PButton>
          )}
        </div>

        {cleared && (
          <PInlineNotification
            state="info"
            heading="All tickets deleted"
            description={`${cleared.length} ticket(s) were removed.`}
            actionLabel="Undo"
            actionIcon="reset"
            onAction={handleUndoClear}
            dismissButton
            onDismiss={() => setCleared(null)}
          />
        )}

        {tickets.length > 0 && (
          <>
            <TicketStats summary={summary} />
            <TicketFilters query={query} onChange={setQuery} />
          </>
        )}

        {tickets.length === 0 ? (
          <div className={styles.empty}>
            <PText color="contrast-medium">No tickets yet. Create the first one above.</PText>
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            <PText color="contrast-medium">No tickets match these filters.</PText>
          </div>
        ) : (
          <TicketTable
            tickets={visible}
            onDelete={handleDelete}
            onStatusChange={handleStatusChange}
          />
        )}
      </section>

      <ClearAllDialog
        open={confirmClear}
        count={tickets.length}
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  );
}
