import type { DataSnapshot, OpsRequest, Stay } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local YYYY-MM-DD. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export type Urgency = 'overdue' | 'today' | 'tomorrow' | 'soon' | 'later'

export function urgency(neededBy: string, now = new Date()): Urgency {
  const t = new Date(neededBy)
  if (t.getTime() < now.getTime()) return 'overdue'
  const k = dayKey(t)
  if (k === dayKey(now)) return 'today'
  if (k === dayKey(addDays(now, 1))) return 'tomorrow'
  if (t.getTime() < addDays(now, 7).getTime()) return 'soon'
  return 'later'
}

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export function fmtDay(iso: string, now = new Date()) {
  const d = new Date(iso)
  const k = dayKey(d)
  if (k === dayKey(now)) return 'Today'
  if (k === dayKey(addDays(now, 1))) return 'Tomorrow'
  if (k === dayKey(addDays(now, -1))) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export const fmtDayTime = (iso: string, now = new Date()) => `${fmtDay(iso, now)} ${fmtTime(iso)}`

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function fmtAgo(iso: string, now = new Date()) {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const h = Math.round(mins / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return `${d} day${d === 1 ? '' : 's'} ago`
}

/** Label like "Overdue · 22 h" / "Needed today 15:00". */
export function urgencyLabel(neededBy: string, now = new Date()) {
  const u = urgency(neededBy, now)
  if (u === 'overdue') {
    const h = Math.max(1, Math.round((now.getTime() - new Date(neededBy).getTime()) / 3_600_000))
    return { u, text: `Overdue · ${h < 48 ? `${h} h` : `${Math.round(h / 24)} d`}` }
  }
  if (u === 'today') return { u, text: `Today ${fmtTime(neededBy)}` }
  if (u === 'tomorrow') return { u, text: `Tomorrow ${fmtTime(neededBy)}` }
  return { u, text: fmtDayTime(neededBy, now) }
}

export const byNeeded = (a: OpsRequest, b: OpsRequest) => a.neededBy.localeCompare(b.neededBy)

export const propName = (s: DataSnapshot, pid: string) => s.properties.find((p) => p.pid === pid)?.name ?? pid

export interface Move {
  stay: Stay
  kind: 'in' | 'out'
  at: string
}

/** Check-ins and check-outs on a local day. */
export function movesOn(s: DataSnapshot, day: Date, pid?: string): Move[] {
  const k = dayKey(day)
  const out: Move[] = []
  for (const stay of s.stays) {
    if (pid && stay.pid !== pid) continue
    if (dayKey(new Date(stay.checkIn)) === k) out.push({ stay, kind: 'in', at: stay.checkIn })
    if (dayKey(new Date(stay.checkOut)) === k) out.push({ stay, kind: 'out', at: stay.checkOut })
  }
  return out.sort((a, b) => a.at.localeCompare(b.at))
}

export const cleaningFor = (s: DataSnapshot, pid: string, iso: string) =>
  s.cleaning.find((c) => c.pid === pid && c.date === dayKey(new Date(iso)))

export function summary(s: DataSnapshot, now = new Date(), pid?: string) {
  const inPid = <T extends { pid: string }>(x: T) => !pid || x.pid === pid
  const today = movesOn(s, now, pid)
  const open = s.requests.filter((r) => r.status === 'open' && inPid(r))
  const soon = [dayKey(now), dayKey(addDays(now, 1))]
  return {
    checkIns: today.filter((m) => m.kind === 'in').length,
    checkOuts: today.filter((m) => m.kind === 'out').length,
    open: open.length,
    overdue: open.filter((r) => urgency(r.neededBy, now) === 'overdue').length,
    review: open.filter((r) => r.needsReview).length,
    noCleaner: s.cleaning.filter((c) => inPid(c) && c.status === 'unassigned' && soon.includes(c.date)).length,
  }
}

/** Stays still to come or in progress, soonest first: what a new request can be linked to. */
export const upcomingStays = (s: DataSnapshot, pid: string, now = new Date()) =>
  s.stays
    .filter((st) => st.pid === pid && new Date(st.checkOut).getTime() > now.getTime())
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))

/** ISO → value for <input type="datetime-local">. */
export function toLocalInput(iso: string) {
  const d = new Date(iso)
  return `${dayKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** <input type="datetime-local"> value → ISO. */
export const fromLocalInput = (v: string) => new Date(v).toISOString()
