# Fiber Ticket Desk

A small support desk for a fiber internet provider, built with Next.js (App
Router) and the [Porsche Design System](https://designsystem.porsche.com/)
React components. Data stays in the browser (`localStorage`).

## What it does

- **Create a ticket:** Customer, Address, Issue (at least 10 characters) and
  Priority (Normal / High). Errors are shown next to the field and disappear
  as soon as the value becomes valid.
- **Severity** is derived, and the rule is shown in the form: a ticket is
  **Critical** when Priority is High, or when the issue says "OOS" or
  "out of service" as a separate word ("choose" or "loose" do not count).
- **Workflow:** each ticket has a status (Open → In progress → Resolved) and a
  creation time.
- **Find tickets:** search by customer, address or issue; filter by status
  (default: everything not resolved) and severity. The list shows unresolved
  before resolved, Critical before Normal, and newest first.
- **Summary:** unresolved Critical, Open, In progress, Resolved and Total.
- **Delete** one ticket, or **Clear all** after a confirmation dialog, with
  Undo right after.

## Stored data

Key `fiber-ticket-desk.tickets` holds a JSON array of tickets.

- Data is only written on a user action, never just by opening the page.
- Tickets saved by the first version (without `status` / `createdAt`) are
  loaded as Open with an unknown creation time ("—").
- Records that are damaged or duplicated are not shown. The page says how many
  were skipped, and the original value is copied to
  `fiber-ticket-desk.tickets.backup` before anything is written.

## Code layout

| Path | Purpose |
|---|---|
| `src/lib/tickets.ts` | Types, severity rule, validation, parsing, filtering, sorting, summary (pure functions) |
| `src/lib/storage.ts` | Reading/writing `localStorage`, backup of unreadable data |
| `src/components/` | `TicketForm`, `TicketTable`, `TicketFilters`, `TicketStats`, `ClearAllDialog` |
| `src/app/page.tsx` | Page state and wiring |

## Commands

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest, src/lib/*.test.ts
npm run typecheck
npm run lint
npm run build
npm run check      # lint + typecheck + test + build
```
