// Shared shapes for everything the dashboard shows. Each real integration
// (Hospitable, LINE, Turno, Notion, Supabase) maps its own data into these.

export type SourceId = 'hospitable' | 'line' | 'turno' | 'notion' | 'supabase'

/** Where a request came from. `manual` = typed in by staff (phone, WhatsApp, photo…). */
export type RequestSource = 'hospitable' | 'line' | 'manual'

export type ManualChannel = 'phone' | 'whatsapp' | 'photo' | 'email' | 'in_person' | 'other'

export type RequestStatus = 'open' | 'done' | 'dismissed'

export type CleaningStatus = 'done' | 'in_progress' | 'assigned' | 'unassigned' | 'unknown'

export interface Property {
  pid: string
  name: string
  area: string
}

export interface Stay {
  id: string
  pid: string
  guest: string
  guests: number
  /** ISO datetime */
  checkIn: string
  /** ISO datetime */
  checkOut: string
  channel: 'Airbnb' | 'Booking.com' | 'Direct'
}

/** One cleaning job (Turno) for a unit on a given day, i.e. a turnover. */
export interface CleaningTask {
  id: string
  pid: string
  /** YYYY-MM-DD (local) */
  date: string
  status: CleaningStatus
  cleaner?: string
  note: string
}

/** Service charge record (Notion). */
export interface ServiceCharge {
  pid: string
  status: 'paid' | 'due' | 'overdue'
  amountThb: number
  /** ISO date */
  due?: string
}

/** Property note from the Supabase knowledge base. */
export interface KbNote {
  id: string
  pid: string
  title: string
  text: string
}

export interface SourceStatus {
  id: SourceId
  label: string
  feeds: string
  state: 'ok' | 'stale' | 'error' | 'not_connected'
  /** ISO datetime of the last successful sync */
  lastSync?: string
  message?: string
}

export interface Requester {
  type: 'guest' | 'owner' | 'staff' | 'other'
  name: string
}

export type HistoryAction =
  | 'created'
  | 'edited'
  | 'assigned'
  | 'done'
  | 'dismissed'
  | 'reopened'
  | 'reviewed'
  | 'updated_by_ai'

export interface HistoryEntry {
  /** ISO datetime */
  at: string
  by: string
  action: HistoryAction
  note?: string
}

export interface OpsRequest {
  id: string
  pid: string
  stayId?: string
  requester: Requester
  /** What is needed, in a few words. */
  title: string
  details?: string
  /** ISO datetime: when it must be ready. */
  neededBy: string
  source: RequestSource
  /** How a manual request reached staff. */
  channel?: ManualChannel
  originalMessage?: { text: string; sentAt: string; link?: string }
  /** Data URL of a photo attached to a manual request. */
  photo?: string
  status: RequestStatus
  /** Set when the AI is unsure (vague, other language, guest changed it…). */
  needsReview?: { reason: string }
  assignee?: string
  /** "AI" or the staff member who added it. */
  createdBy: string
  createdAt: string
  history: HistoryEntry[]
}

export interface DataSnapshot {
  properties: Property[]
  stays: Stay[]
  cleaning: CleaningTask[]
  charges: ServiceCharge[]
  kb: KbNote[]
  sources: SourceStatus[]
  requests: OpsRequest[]
  staff: string[]
}

export const CHANNEL_LABEL: Record<ManualChannel, string> = {
  phone: 'Phone call',
  whatsapp: 'WhatsApp',
  photo: 'Photo',
  email: 'Email',
  in_person: 'In person',
  other: 'Other',
}

export const SOURCE_LABEL: Record<RequestSource, string> = {
  hospitable: 'Hospitable',
  line: 'LINE',
  manual: 'Manual',
}
