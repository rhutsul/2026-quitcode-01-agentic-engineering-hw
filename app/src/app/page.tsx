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
import { BACKUP_KEY, isOnlyCopyAtRisk, loadTickets, saveTickets } from "@/lib/storage";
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
  // True while the main key holds the only copy of records we could not read
  // (their backup failed). Saving would overwrite them, so it is blocked until
  // the user explicitly accepts the loss.
  const [writesBlocked, setWritesBlocked] = useState(false);
  const [saveError, setSaveError] = useState(false);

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
    setWritesBlocked(isOnlyCopyAtRisk(result));
  }, []);

  // Every user action goes through here. Storage is written first; the screen
  // changes only if the write succeeded, so what the user sees is what will
  // still be there after a reload.
  const commit = (next: Ticket[]): boolean => {
    if (writesBlocked || !saveTickets(window.localStorage, next)) {
      setSaveError(!writesBlocked);
      return false;
    }
    setSaveError(false);
    setTickets(next);
    return true;
  };

  const handleCreate = (draft: TicketDraft): boolean => {
    const saved = commit([...tickets, createTicket(draft, crypto.randomUUID(), Date.now())]);
    if (saved) setCleared(null);
    return saved;
  };

  const handleDelete = (id: string) => {
    commit(tickets.filter((ticket) => ticket.id !== id));
  };

  const handleStatusChange = (id: string, status: Status) => {
    commit(setStatus(tickets, id, status));
  };

  const handleConfirmClear = () => {
    if (commit([])) setCleared(tickets);
    setConfirmClear(false);
  };

  const handleUndoClear = () => {
    if (cleared && commit(cleared)) setCleared(null);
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
              : "A backup copy could not be written, so saving is paused: the next save would erase " +
                "these records for good. Free up browser storage and reload, or discard them to continue.")
          }
          {...(writesBlocked
            ? {
                actionLabel: "Discard them and continue",
                actionIcon: "delete" as const,
                onAction: () => {
                  setWritesBlocked(false);
                  setLoadNotice(null);
                },
              }
            : { dismissButton: true, onDismiss: () => setLoadNotice(null) })}
        />
      )}

      {saveError && (
        <PInlineNotification
          state="error"
          heading="Changes were not saved"
          description="Browser storage refused the write (it may be full or blocked). Nothing was changed; your form input is kept, so you can try again."
          dismissButton
          onDismiss={() => setSaveError(false)}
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
