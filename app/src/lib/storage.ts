import { parseTicket, type Ticket } from "./tickets";

export const STORAGE_KEY = "fiber-ticket-desk.tickets";
// Raw copy of anything we could not read, kept before the first write so a
// bad record is never lost silently.
export const BACKUP_KEY = "fiber-ticket-desk.tickets.backup";

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

export type LoadResult = {
  tickets: Ticket[];
  // Number of stored entries that were not valid tickets (or 1 when the whole
  // value was not readable JSON array). 0 means everything loaded.
  skipped: number;
  // True when the unreadable original was copied to BACKUP_KEY.
  backedUp: boolean;
};

export const loadTickets = (storage: KeyValueStorage): LoadResult => {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { tickets: [], skipped: 0, backedUp: false };
  }
  if (raw === null) return { tickets: [], skipped: 0, backedUp: false };

  const tickets: Ticket[] = [];
  let skipped = 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const seen = new Set<string>();
      for (const entry of parsed) {
        const ticket = parseTicket(entry);
        // Duplicated ids would make React keys and delete-by-id ambiguous.
        if (ticket && !seen.has(ticket.id)) {
          seen.add(ticket.id);
          tickets.push(ticket);
        } else {
          skipped += 1;
        }
      }
    } else {
      skipped = 1;
    }
  } catch {
    skipped = 1;
  }

  if (skipped === 0) return { tickets, skipped, backedUp: false };

  let backedUp = false;
  try {
    storage.setItem(BACKUP_KEY, raw);
    backedUp = true;
  } catch {
    // Storage is full or blocked; the UI still reports what was skipped.
  }
  return { tickets, skipped, backedUp };
};

// When some stored data could not be read AND could not be backed up, the
// main key still holds the only copy of it. Any save would replace it with
// the filtered list, so writes stay blocked until the user explicitly
// accepts losing the unreadable records.
export const isOnlyCopyAtRisk = (result: LoadResult): boolean =>
  result.skipped > 0 && !result.backedUp;

export const saveTickets = (storage: KeyValueStorage, tickets: Ticket[]): boolean => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tickets));
    return true;
  } catch {
    return false;
  }
};
