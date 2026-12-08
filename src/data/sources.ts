// The seam between the dashboard and the outside world.
//
// Today everything comes from `sampleSource`. To go live, implement
// `OpsDataSource` with real connectors and swap it in `store.tsx`:
//
//   Hospitable  → stays, guest chats → AI → OpsRequest (source: 'hospitable')
//   LINE bot    → one group per PID   → AI → OpsRequest (source: 'line')
//   Turno       → CleaningTask (read-only; needs API approval from Turno)
//   Notion      → ServiceCharge
//   Supabase    → KbNote, and the shared request table (incl. manual requests)
//
// Only new messages should be sent to the AI on each sync, to keep it quick
// and affordable (concept doc, WHAT IF 3).
import { buildSample } from './sample'
import type { DataSnapshot, OpsRequest } from './types'

export interface OpsDataSource {
  /** Everything the dashboard needs for the current window of days. */
  load(now: Date): Promise<DataSnapshot>
  /** Persist a new or changed request (the single shared list). */
  saveRequest(request: OpsRequest): Promise<void>
}

export const sampleSource: OpsDataSource = {
  load: async (now) => buildSample(now),
  // Sample mode keeps changes in the browser (localStorage, see store.tsx).
  saveRequest: async () => {},
}
