# Coproperty Operations Dashboard

One screen, organised by PID, showing today's and tomorrow's arrivals and departures, cleaning status, and every open guest and owner request, so nothing a guest asked for is forgotten. Built from the 4MAT concept doc (`../doc/4MAT_Coproperty_Operations_Dashboard.docx`).

This version runs on **sample data** that is generated relative to today. Changes are kept in the browser (localStorage). The sample data is rebuilt each new day, and you can also rebuild it with **Reset sample data** in the footer.

```bash
npm install
npm run dev      # http://localhost:5180
npm run build
```

## What it does

- **Today**: summary counts, open requests grouped as overdue/today, tomorrow and later, and check-ins and check-outs with cleaning status.
- **Requests**: the full list, filterable by status, source, assignee, needed-by and "AI needs a check", with search. Done and dismissed requests stay here as the record.
- **Properties**: one card per PID with its open requests, stays, next cleaning, service charge and knowledge-base notes.
- **Request drawer**:
  - shows the original message, the linked stay, property notes and the history
  - actions: mark done (with a note), dismiss (with a reason, e.g. an AI mistake), reopen, edit, assign, and confirm an AI result that was flagged as unsure
- **Add request manually** (top-bar button, the `N` key, "+ Request" on a stay row or property card):
  - covers phone calls, WhatsApp, photos, email and in-person requests the AI never sees
  - a manual request joins the same open list and counts, has the same lifecycle, and is badged "Manual · {channel}"
- **Source status strip**: shows each source's last sync, and says clearly when a source is stale or not connected.

Out of scope for v1, as the concept doc says: replying to guests, pricing, payments, accounting, and changing Turno jobs.

## Going live

The next version runs inside ChatGPT as an MCP app hosted on Vercel. The build plan is in [`docs/CHATGPT_APP_PLAN.md`](docs/CHATGPT_APP_PLAN.md), and coding agents should start from [`AGENTS.md`](AGENTS.md).

All data comes through `OpsDataSource` in `src/data/sources.ts`. Implement it and swap it in at `src/data/store.tsx`:

| Source | Feeds | Notes |
|---|---|---|
| Hospitable | `Stay`, guest chats → AI → `OpsRequest` (`source: 'hospitable'`) | Only send new messages to the AI |
| LINE | PID operation groups → AI → `OpsRequest` (`source: 'line'`) | A bot must be added to each group |
| Turno | `CleaningTask` (read-only) | API access needs Turno's approval |
| Notion | `ServiceCharge` | |
| Supabase | `KbNote`, plus the shared request table, manual requests included | `saveRequest` writes here |

Types live in `src/data/types.ts`. Sample data is in `src/data/sample.ts`.
