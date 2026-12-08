# Plan: Coproperty Ops Dashboard as a ChatGPT app (MCP), hosted on Vercel

This plan is for the coding agent that will build the next version of this repo. Read the whole thing before starting. Work phase by phase. Each phase ends with a check that must pass before moving on.

> **Verify before you build.** ChatGPT apps and MCP tooling change quickly. The facts below come from the official docs as read in December 2026. Section 9 lists what to re-check. If a current doc disagrees with this plan, follow the doc and note the change in this file.

---

## 1. Where things stand

The repo is a working **Vite + React 19 + TypeScript + Tailwind 3** dashboard. It runs on **sample data** and keeps changes in the browser (localStorage). Read `README.md` first.

| Area | Files | Notes |
|---|---|---|
| Data types | `src/data/types.ts` | `OpsRequest`, `Stay`, `CleaningTask`, `ServiceCharge`, `KbNote`, `SourceStatus`, `DataSnapshot`. **Keep these as the contract** between server and widget. |
| Sample data | `src/data/sample.ts` | `buildSample(now)`: data relative to today. Has no React or DOM code, so the server can use it. |
| Helpers | `src/data/selectors.ts` | Urgency, sorting, counts, date formatting. No React or DOM code. |
| Data seam | `src/data/sources.ts` | `OpsDataSource` interface with `sampleSource`. This is where the MCP-backed source plugs in. |
| State | `src/data/store.tsx` | React context. Writes history entries client-side and saves to localStorage. |
| UI | `src/App.tsx`, `src/views/*`, `src/components/*` | Today / Requests / Properties tabs, request drawer, **Add request manually** modal. |

Product rules from the concept doc still apply:
- v1 **reads and tracks only**. No replies to guests, pricing, payments, accounting, or changes to Turno jobs.
- Manual requests (phone, WhatsApp, photo, email, in person) are first-class. They share one list, one lifecycle and the same counts with AI-found requests.

## 2. Target

Staff use the dashboard **inside ChatGPT**:
- They open it fullscreen from a chat, e.g. "@Coproperty Ops open today's dashboard".
- They ask questions in chat, e.g. "what's still open at PID-103?".
- They can add a request by just saying it, e.g. "the guest at Thonglor Loft called, wants an extra pillow by 3pm".

```
ChatGPT ──MCP (Streamable HTTP)──▶ Vercel: /api/mcp  ──▶ Supabase (Postgres + Storage)
   │                                   │  tools + ui:// widget resource
   └─ renders widget (iframe) ◀────────┘
Vercel: /api/line-webhook  ◀── LINE groups (phase 4)
Vercel: /api/cron/sync     ◀── scheduled: Hospitable / Notion / Turno pull + AI extraction (phase 4)
```

There is one Vercel project, built from this repo:
- the static web build (the local sample demo stays useful for development)
- the MCP server function
- later, the webhook and sync functions

## 3. Key technical facts (from current docs; re-verify, see §9)

**MCP server on Vercel**
- Use `mcp-handler` **v2** with `@modelcontextprotocol/server` **v2** and `zod` **v4**: `npm i mcp-handler@^2 @modelcontextprotocol/server@^2 zod@^4`.
- Node 22+: set it in `package.json` `engines` and in the Vercel project settings.
- `createMcpHandler(init, options)` returns a web-standard `(Request) => Promise<Response>`.
- v2 has no `basePath`, no Redis and no SSE. Streamable HTTP is the only transport, and the route is wherever you mount the handler.
- Register with `server.registerTool(name, { title, description, inputSchema: z.object({...}), outputSchema?, annotations?, _meta? }, handler)` and `server.registerResource(...)`. The variadic `server.tool()` is gone in v2.
- This is a **Vite project, not Next.js**. Mount the handler as a plain Vercel Function in `api/mcp.ts`, using `export default { fetch: handler }` (or `export const GET = handler; export const POST = handler`). The docs only show Next.js. **Confirm this works in Phase 1.** If it doesn't, the fallback is to mount the same `createMcpHandler` handler under Hono in `api/mcp.ts`.
- Files in `api/` whose names start with `_` are not deployed as functions. Use that for shared server code, or put it in `server/`.

**ChatGPT app (MCP Apps standard)**
- Widget resource:
  - URI `ui://widget/ops-dashboard.html`, MIME type **`text/html;profile=mcp-app`**. Older tutorials use `text/html+skybridge`; do not use it.
  - Resource `_meta`:
    - `ui.csp`: `{ connectDomains: [], resourceDomains: [...] }`. List every external origin the widget loads.
    - `ui.domain`: your Vercel production origin. This is required for submission.
    - `ui.prefersBorder: false`.
    - `openai/widgetDescription`: one sentence the model sees.
    - `openai/ui`: `{ availableDisplayModes: ['inline','fullscreen'] }`.
- Linking a tool to the widget:
  - Use `_meta.ui.resourceUri = 'ui://widget/ops-dashboard.html'`. The ChatGPT alias is `openai/outputTemplate`.
  - Use `_meta.ui.visibility`: `['model','app']` by default, or `['app']` for tools only the widget calls.
  - Status text goes in `openai/toolInvocation/invoking` and `openai/toolInvocation/invoked`, at most 64 chars each.
- Tool results:
  - `structuredContent` is seen by the model **and** the widget. It must match `outputSchema`, so keep it concise.
  - `content` is text for the model.
  - `_meta` is seen **only by the widget**. It is not secret, but it keeps bulky data out of the model's context.
- Every tool sets `annotations`: `readOnlyHint`, `destructiveHint`, `openWorldHint` (all required booleans), plus optional `idempotentHint`.
- **Widget side:** prefer the MCP Apps bridge, `@modelcontextprotocol/ext-apps`:
  ```ts
  import { App } from '@modelcontextprotocol/ext-apps'
  const app = new App({ name: 'Coproperty Ops', version: '1.0.0' })
  app.ontoolresult = (result) => { /* result.structuredContent, result._meta */ }
  await app.connect()
  const r = await app.callServerTool({ name: 'mark_request_done', arguments: { id, note } })
  ```
  Use `window.openai` only for ChatGPT-only extras, and feature-detect it:
  - `requestDisplayMode({ mode: 'fullscreen' })`
  - `theme`
  - `setWidgetState`
  - the `openai:set_globals` event
- The widget is **one self-contained HTML document**: inline JS and CSS. Any external origin (fonts, images) must be declared in `ui.csp.resourceDomains`.
- Connecting to ChatGPT:
  1. Go to chatgpt.com/plugins, choose **+**, then **Add custom MCP server**.
  2. Enter the URL **including `/api/mcp`**, choose the auth type, then **Create as a plugin**.
  3. Install it, start a new chat and @-mention it.
  4. After any change to tools, schemas or the widget, redeploy and press **Refresh** on the connection.
  - The endpoint must be public HTTPS; ChatGPT can't reach localhost.
  - Company workspace policy may restrict custom MCP servers. Check with the workspace admin.
- Auth for real use: OAuth 2.1 per the MCP authorization spec.
  - Serve protected-resource metadata at `/.well-known/oauth-protected-resource`.
  - Unauthenticated requests get `401` with `WWW-Authenticate: Bearer resource_metadata="…"`.
  - The authorization server must support PKCE S256. Client ID Metadata Documents (CIMD) are preferred over dynamic client registration (DCR).
  - `mcp-handler` provides `withMcpAuth` and `protectedResourceHandler`.
  - For development only, tools can declare `securitySchemes: [{ type: 'noauth' }]`.

**Vercel Cron:**
- Configure it in `vercel.json` under `"crons"`. It sends a GET to production only, with `Authorization: Bearer $CRON_SECRET`.
- **The Hobby plan allows at most once a day**, so a 5–15 min sync needs Pro or another scheduler (e.g. Supabase scheduled functions).
- Delivery is best effort and can fire twice, so jobs must be idempotent.

## 4. Target repo layout (new or changed)

```
api/
  mcp.ts                     # MCP server: tools + widget resource (Phase 1–2)
  line-webhook.ts            # Phase 4
  cron/sync.ts               # Phase 4
  _generated/widget-html.ts  # build output: export const WIDGET_HTML = "<!doctype html>…" (gitignored)
server/
  store.ts                   # OpsStore interface + pickStore() (Supabase if env set, else SampleStore)
  store-sample.ts            # in-memory, seeded from buildSample(); DEMO ONLY (resets on cold start)
  store-supabase.ts          # Phase 3
  tools.ts                   # registerTools(server, store): all tool definitions
  widget.ts                  # registerWidget(server): the ui:// resource
  schemas.ts                 # zod schemas mirroring src/data/types.ts
src/
  data/actions.ts            # NEW pure functions: createRequest(), applyAction(); used by server AND local sample
  data/sources.ts            # add mcpSource (bridge) next to sampleSource
  widget-main.tsx            # widget entry: picks mcpSource, ChatGPT host tweaks
widget.html                  # Vite HTML entry for the widget build
vite.widget.config.ts        # single-file build (vite-plugin-singlefile) → dist-widget/widget.html
scripts/embed-widget.mjs     # dist-widget/widget.html → api/_generated/widget-html.ts
supabase/migrations/001_ops.sql
vercel.json
.env.example
```

## 5. Phases

### Phase 0: prepare the shared core (no behaviour change)
1. **Move the write logic into `src/data/actions.ts` as pure functions:**
   - `createRequest(input: NewRequest, by: string, now: Date): OpsRequest`
   - `applyAction(r: OpsRequest, action: RequestAction, by: string, now: Date): OpsRequest`
   - `RequestAction` is a union: `done{note?}`, `dismiss{reason}`, `reopen{note?}`, `assign{assignee?}`, `confirm_review{note?}`, `edit{patch, note?}`.
   - The bodies are the logic currently inline in `store.tsx` (history entries, `Added manually · {channel}` note, ID generation). On the server, generate IDs with `crypto.randomUUID()`-based ids.
2. **Change `OpsDataSource` to be action-based**, so the server is the authority:
   ```ts
   interface OpsDataSource {
     load(now: Date): Promise<DataSnapshot>
     addRequest(input: NewRequest): Promise<OpsRequest>
     act(id: string, action: RequestAction): Promise<OpsRequest>
   }
   ```
   - `sampleSource` implements this locally with `actions.ts` and localStorage, as today.
   - `store.tsx` applies the change optimistically, then replaces it with the returned request. On error it rolls back and shows a toast.
3. Keep `src/data/{types,sample,selectors,actions}.ts` free of React and DOM imports, because the server imports them.

**Check:** `npm run build` passes. The local app (`npm run dev`) behaves exactly as before: add, done, dismiss, reopen, edit, assign, "Looks right", reload keeps changes.

### Phase 1: MCP server with tools, on Vercel, sample-backed
1. **Install** `mcp-handler@^2 @modelcontextprotocol/server@^2 zod@^4`. Add `"engines": { "node": ">=22" }`.
2. **`server/store.ts`** defines the `OpsStore` interface, with the same methods as `OpsDataSource` plus `listOpen(filter)` and `moves(day, pid?)`.
   - `SampleStore` keeps a module-level snapshot seeded from `buildSample(new Date())`. It is **demo only**: the data resets on a cold start and differs between instances.
3. **`server/tools.ts`** registers the tools below. Each tool has a `title`, a plain-language `description` (say *when* to use it), `inputSchema`, `outputSchema` where it returns `structuredContent`, and `annotations`.

| Tool | Visibility | Input | Returns | Annotations |
|---|---|---|---|---|
| `open_ops_dashboard` | model, app | `{ pid?: string, tab?: 'today'\|'requests'\|'properties' }` | `structuredContent`: summary counts and the first ~10 open requests (id, title, pid, neededBy, urgency). `_meta.snapshot`: full `DataSnapshot` for the widget. `_meta.ui.resourceUri` points to the widget. | readOnly ✓, destructive ✗, openWorld ✗ |
| `get_ops_snapshot` | **app only** | `{ pid?: string }` | `_meta.snapshot` (widget refresh) and a short `structuredContent` | readOnly ✓ |
| `list_open_requests` | model, app | `{ pid?, when?: 'overdue'\|'today'\|'tomorrow'\|'week', needsReview?: boolean, source?: 'hospitable'\|'line'\|'manual' }` | concise list | readOnly ✓ |
| `get_arrivals_departures` | model, app | `{ day: 'today'\|'tomorrow', pid? }` | check-ins and check-outs with cleaning status | readOnly ✓ |
| `add_request` | model, app | `{ pid, title, neededBy (ISO 8601 with offset), channel: 'phone'\|'whatsapp'\|'photo'\|'email'\|'in_person'\|'other', stayId?, requesterType?: 'guest'\|'owner'\|'other', requesterName?, message?, assignee?, photo? (data URL ≤ 300 KB, widget only) }` | the created `OpsRequest` | readOnly ✗, destructive ✗, openWorld ✗ |
| `mark_request_done` | model, app | `{ id, note? }` | updated request | readOnly ✗, destructive ✗, idempotent ✓ |
| `dismiss_request` | model, app | `{ id, reason }` | updated request | readOnly ✗, destructive ✗ (reversible) |
| `reopen_request` | model, app | `{ id, note? }` | updated request | readOnly ✗, destructive ✗ |
| `edit_request` | model, app | `{ id, title?, details?, neededBy?, pid?, stayId?, assignee?, confirmReview?: boolean, note? }` | updated request | readOnly ✗, destructive ✗ |

**Tool rules**
- **`add_request` description:**
  - Tell the model to use it for requests that arrived by phone, WhatsApp, photo, email or in person.
  - If the property or the needed-by time is unclear, the model asks the user instead of guessing.
  - When a guest is named, the model resolves `stayId` by calling `get_arrivals_departures` or `list_open_requests` first. Better still, return the property's upcoming stays in the error message when `stayId` is ambiguous.
  - Default `neededBy` to the linked stay's check-in if it is still in the future.
- Validate that `pid` and `stayId` exist and belong together. Return a clear tool error message if not.
- `by` (the staff name):
  - **Phase 1:** take an optional `staffName` input; default `"ChatGPT user"`.
  - **Phase 5:** derive it from the OAuth token, and remove `staffName`.
- Times: the team is in **Asia/Bangkok** (UTC+7).
  - Accept and return ISO 8601 with offset.
  - Never interpret a bare "3pm" as UTC: put the timezone in tool descriptions and add `TZ=Asia/Bangkok` handling on the server.
  - Note: `selectors.ts` uses the runtime's local time. On Vercel that is UTC, so compute "today/tomorrow" for Bangkok explicitly on the server, e.g. with `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' })`.

4. **`api/mcp.ts`:**
   ```ts
   import { createMcpHandler } from 'mcp-handler'
   import { registerTools } from '../server/tools'
   import { registerWidget } from '../server/widget'
   import { pickStore } from '../server/store'
   const handler = createMcpHandler((server) => {
     const store = pickStore()
     registerWidget(server)
     registerTools(server, store)
   }, { serverInfo: { name: 'coproperty-ops', version: '0.2.0' } })
   export default { fetch: handler }
   ```
5. **Add `vercel.json`**, keeping the web build:
   ```json
   {
     "$schema": "https://openapi.vercel.sh/vercel.json",
     "framework": "vite",
     "buildCommand": "npm run build",
     "outputDirectory": "dist",
     "functions": { "api/mcp.ts": { "maxDuration": 60 } }
   }
   ```

**Check:**
- `vercel dev`, then `npx @modelcontextprotocol/inspector@latest` connected to `http://localhost:3000/api/mcp`:
  - every tool lists, with its schema
  - `list_open_requests` returns the sample requests
  - `add_request` followed by `list_open_requests` shows the new one, with source `manual`
- After a preview deploy, the same calls work against `https://<preview>.vercel.app/api/mcp`.

### Phase 2: the widget inside ChatGPT
1. **Build the widget as one file.**
   - `widget.html` and `src/widget-main.tsx` reuse `App` but plug in `mcpSource`.
   - `vite.widget.config.ts` uses `vite-plugin-singlefile` and outputs `dist-widget/widget.html`.
   - `scripts/embed-widget.mjs` writes `api/_generated/widget-html.ts`, which exports the HTML as a string.
   - Escape it with `JSON.stringify` (this also handles `</script`). Gitignore the generated file.
   - Update scripts:
     - `"build:widget": "vite build -c vite.widget.config.ts && node scripts/embed-widget.mjs"`
     - `"build": "npm run build:widget && tsc -b && vite build"`
   - **Verify that Vercel bundles `api/mcp.ts` after the build command has run**, so the generated file exists. If it doesn't, commit the generated file and add a CI check that it is up to date.
2. **`server/widget.ts`** registers the resource:
   - `uri: 'ui://widget/ops-dashboard.html'`, `mimeType: 'text/html;profile=mcp-app'`, `text: WIDGET_HTML`
   - `_meta`:
     - `ui.csp`:
       - `resourceDomains`: `fonts.googleapis.com` and `fonts.gstatic.com` (verify hostnames), plus the Supabase Storage origin for photos in Phase 3.
       - Or drop Google Fonts in the widget and use the system font stack, so the list stays empty.
     - `ui.domain`: the production origin.
     - `openai/widgetDescription`: "Coproperty operations dashboard: today's arrivals, departures, cleaning and open guest/owner requests".
     - `openai/ui.availableDisplayModes`: `['inline','fullscreen']`.
   - **Version the URI** (e.g. `ops-dashboard-v2.html`) whenever the widget changes in a breaking way, because ChatGPT caches templates.
3. **`mcpSource`** (in `src/data/sources.ts`):
   - `load` takes the snapshot from the initial `ontoolresult` (`_meta.snapshot`), or calls `get_ops_snapshot`.
   - `addRequest` and `act` call the matching tools and return the server's `OpsRequest`.
   - Refresh the snapshot after each write, or every 60 s while the widget is visible.
4. **Host tweaks in widget mode:**
   - Request fullscreen on open when available: feature-detect `window.openai?.requestDisplayMode`.
   - Follow the host theme. Switch Tailwind `darkMode` from `'media'` to `['class', '[data-theme="dark"]']`, and set `data-theme` from the host context / `window.openai.theme`. In the web build, keep following `prefers-color-scheme`.
   - Hide **Reset sample data**. Hide the **You are** picker once Phase 5 auth exists; until then it fills `staffName`.
   - Don't use localStorage for data in widget mode. Use `setWidgetState` only for UI state (tab, property filter), if useful.
   - Keep every interaction working inside the sandboxed iframe: `<dialog>`, the popover toast, file input for photos, the `N` shortcut.
   - Test that `<dialog>` and `showPopover()` behave in the ChatGPT iframe. If not, fall back to plain fixed-position overlays.
5. Make the open request list's **"+ Add request" the most visible action**. Manual entry is the reason the list can be complete.

**Check:**
- Deploy to Vercel, then in ChatGPT: **Plugins**, **+**, **Add custom MCP server**, URL `https://<project>.vercel.app/api/mcp`, auth **None** for now.
- In a new chat:
  - "@Coproperty Ops open the dashboard" renders the widget fullscreen.
  - Mark done, add a request with WhatsApp + photo, and "Looks right" all work and persist on refresh. Within one warm instance only, until Phase 3.
  - Saying "add a request for PID-102: extra pillow by 3pm today, guest called" creates it, and it appears in the widget.

### Phase 3: Supabase as the single source of truth
1. **`supabase/migrations/001_ops.sql`** creates:
   - `properties(pid pk, name, area)`
   - `stays(id pk, pid fk, guest, guests, check_in timestamptz, check_out timestamptz, channel, source_ref)`
   - `cleaning_tasks(id pk, pid fk, date, status, cleaner, note, source_ref)`
   - `service_charges(pid fk, status, amount_thb, due)`
   - `kb_notes(id pk, pid fk, title, text)`
   - `source_status(id pk, state, last_sync, message)`
   - `requests`, with columns for every `OpsRequest` field:
     - `id`, `pid`, `stay_id`, `requester_type`, `requester_name`, `title`, `details`, `needed_by`
     - `source`, `channel`, `message_text`, `message_sent_at`, `message_link`, `source_message_id` (unique, for dedupe)
     - `photo_path`, `status`, `needs_review_reason`, `assignee`, `created_by`, `created_at`, `updated_at`
   - `request_events(id, request_id fk, at, by, action, note)`: the history.
   - `staff(id, name, email, active)`.
   - Indexes: `requests(status, needed_by)`, `requests(pid)`.
2. **`SupabaseStore`:**
   - Server-side only, using `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` from Vercel env. **Never expose the key to the widget.**
   - Enable RLS on all tables. The service role bypasses it, and that is the only client.
   - Write each action and its `request_events` row in one transaction, through an RPC function.
3. **Photos:**
   - Upload to a private Storage bucket `request-photos`.
   - The snapshot returns short-lived signed URLs.
   - Add the Supabase origin to `ui.csp.resourceDomains`.
4. Seed script: `npm run seed` loads `buildSample()` into Supabase for testing.
5. `pickStore()` uses Supabase when its env vars are set. Otherwise it falls back to `SampleStore` and logs a warning.

**Check:** two different ChatGPT users see the same requests. A request added in chat shows in the other user's widget after a refresh. Every change has a `request_events` row.

### Phase 4: real sources and AI extraction
Build these one at a time, as the concept doc says: *add sources one at a time, keeping one shared list of requests at the centre*.

1. **Hospitable:** sync stays and guest messages.
   - Check the current Hospitable API for bookings, messages and webhooks. Prefer webhooks for new messages where available.
   - Store a cursor so that **only new messages** go to the AI.
2. **LINE:** `api/line-webhook.ts` receives group messages.
   - Verify `x-line-signature` (HMAC-SHA256 with the channel secret) on the raw body.
   - Map group ID to PID through a `line_groups(group_id, pid)` table.
   - The bot must be added to each PID group.
3. **AI extraction:** `server/ai/extract.ts` takes new messages plus booking context and returns zero or more candidate requests: `{ title, neededBy, requesterType, confidence, needsReviewReason?, sourceMessageId, updatesRequestId? }`.
   - Upsert on `source_message_id`.
   - If a later message changes or cancels a request, update the existing request and add an `updated_by_ai` event; don't create a duplicate.
   - Set `needs_review_reason` for vague requests, non-English messages (include the translation) and low confidence.
   - Model and provider are the team's choice. Keep the prompt and the output schema in this file, and log inputs and outputs for accuracy review. Accuracy is the concept doc's biggest open question.
4. **Notion:** service charges, read-only.
5. **Turno:** cleaning tasks, read-only, **only once Turno approves API access**. Until then `source_status.turno = not_connected`.
6. **Scheduling:**
   - `api/cron/sync.ts` checks `Authorization: Bearer ${CRON_SECRET}`, runs each sync idempotently, and updates `source_status` (last_sync, or error message).
   - Hobby allows once a day. For every 10–15 min use Vercel Pro, or Supabase scheduled functions calling the same endpoint.

**Check:**
- A test message in a LINE test group shows up as a request with source LINE within one sync.
- A Hospitable test message does the same.
- A stopped source shows as stale or failing in the strip.

### Phase 5: per-user sign-in
1. **Pick an OAuth 2.1 authorization server** that supports PKCE S256 and, ideally, CIMD: Supabase Auth if it can act as an OAuth server for third-party clients, or Auth0, Clerk or WorkOS.
2. Wrap the handler: `withMcpAuth(handler, verifyToken, { required: true, resourceMetadataPath: '/.well-known/oauth-protected-resource' })`.
3. Serve `protectedResourceHandler({ authServerUrls: [...] })` at `/.well-known/oauth-protected-resource`, through a Vercel rewrite to an `api/` function.
4. Allow ChatGPT's redirect URI as shown on the connection page, e.g. `https://chatgpt.com/connector_platform_oauth_redirect`.
5. Map the token's email to `staff`. Unknown users get a clear error. Remove `staffName` from tool inputs and the **You are** picker.
6. Set `securitySchemes: [{ type: 'oauth2', scopes: [...] }]` on tools. Return `_meta['mcp/www_authenticate']` when a login is needed.

**Check:**
- Without signing in, tools return 401 / a login prompt.
- After signing in, history entries show the real staff name.

## 6. Environment variables (Vercel → Project → Settings → Environment Variables; list them in `.env.example` without values)

| Variable | Phase | Purpose |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | 3 | Data store (server only) |
| `PUBLIC_ORIGIN` | 2 | `ui.domain` and absolute URLs |
| `CRON_SECRET` | 4 | Protects `/api/cron/*` |
| `HOSPITABLE_API_TOKEN` | 4 | Bookings and messages |
| `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN` | 4 | LINE webhook |
| `NOTION_TOKEN`, `NOTION_CHARGES_DB_ID` | 4 | Service charges |
| `TURNO_API_KEY` | 4 (when approved) | Cleaning |
| AI provider key | 4 | Request extraction |
| OAuth issuer, audience, client settings | 5 | Sign-in |

## 7. Guardrails
- **Scope:**
  - No tool may message guests, change bookings or prices, take payments, or write to Turno.
  - Tools that could do any of this must not exist in v1.
- **Secrets:**
  - Secrets live only in Vercel env vars.
  - Nothing secret goes in `structuredContent`, `content`, `_meta` or the widget bundle.
  - Never commit `.env*` other than `.env.example`.
- **Guest data:**
  - Guest names and messages pass through ChatGPT and the AI provider.
  - Before connecting real chats, confirm this is acceptable under Thailand's PDPA and the company's ChatGPT workspace data settings.
  - Keep model-visible output (`structuredContent`) to what's needed.
- **Annotations:** set honestly (§3). They are hints, not access control. Enforce on the server.
- **Model-visible text:** keep tool descriptions and `structuredContent` short, because the model reads them verbatim.

## 8. Definition of done (v1 in ChatGPT)
- From a company ChatGPT account, a staff member can:
  1. Open the dashboard fullscreen and see today's and tomorrow's arrivals, departures, cleaning and open requests.
  2. Add a request **manually** from the widget, with WhatsApp text and a photo, or by just telling ChatGPT. It joins the same list.
  3. Open a request, see the original message, mark it done, dismiss it, reopen it, edit it or assign it. Each change is recorded with who and when.
  4. Ask "what's overdue?" in chat and get the right answer from `list_open_requests`.
- The data is shared by everyone (Supabase) and survives redeploys.
- Each source shows when it last synced.

## 9. Re-verify before building
1. `mcp-handler` v2 inside a **plain Vercel Function in a Vite project** (`api/mcp.ts`, `export default { fetch }`). The docs only show Next.js.
2. `@modelcontextprotocol/server` v2: the exact `registerResource` signature and where `_meta` goes on tools and resources.
3. Whether `@modelcontextprotocol/ext-apps` server helpers (`registerAppTool`) work with SDK v2. If not, set `_meta.ui.resourceUri` by hand.
4. The current widget MIME type (`text/html;profile=mcp-app`), `ui.csp` field names, and the Google Fonts hostnames.
5. That Vercel bundles functions after `buildCommand` has run, so the generated widget HTML is included.
6. Hospitable API and webhooks for messages. LINE Messaging API webhooks for group messages.
7. ChatGPT company workspace: are custom MCP servers / developer plugins allowed, and who must approve them.
8. Vercel plan: cron frequency (Hobby allows once a day).

Sources consulted for this plan:
- OpenAI Apps SDK docs: developers.openai.com/apps-sdk (build/mcp-server, build/chatgpt-ui, reference), developers.openai.com/plugins/deploy/connect-chatgpt, developers.openai.com/plugins/build/auth
- Vercel: vercel.com/docs/mcp/deploy-mcp-servers-to-vercel, vercel.com/kb/guide/mcp-server-chatgpt-connector, vercel.com/docs/functions, vercel.com/docs/cron-jobs
- github.com/vercel/mcp-handler (README, docs/ADVANCED.md)
- modelcontextprotocol.io/docs/extensions/apps
