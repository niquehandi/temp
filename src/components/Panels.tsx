import clsx from 'clsx'
import { LogIn, LogOut, Plus } from 'lucide-react'
import { addDays, cleaningFor, fmtAgo, fmtTime, movesOn, propName, summary, type Move } from '../data/selectors'
import { useData } from '../data/store'
import type { CleaningTask, SourceStatus } from '../data/types'
import { useUi } from '../ui-state'
import { Badge, Button, type Tone } from './ui'

/* ---------- Sync status (doc WHAT IF 1: say when a source stops syncing) ---------- */

const stateTone: Record<SourceStatus['state'], string> = {
  ok: 'bg-ok',
  stale: 'bg-warn',
  error: 'bg-bad',
  not_connected: 'bg-ink-muted',
}

function stateText(s: SourceStatus) {
  if (s.state === 'not_connected') return 'Not connected'
  if (s.state === 'error') return 'Sync failed'
  const ago = s.lastSync ? fmtAgo(s.lastSync) : 'never'
  return s.state === 'stale' ? `Stale · ${ago}` : ago
}

export function SyncStrip() {
  const { sources } = useData()
  const problems = sources.filter((s) => s.state !== 'ok')
  return (
    <section aria-label="Data sources" className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-2">
        {sources.map((s) => (
          <li
            key={s.id}
            title={s.message ?? s.feeds}
            className="flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-[12px]"
          >
            <span className={clsx('h-2 w-2 rounded-full', stateTone[s.state])} aria-hidden />
            <span className="font-semibold text-ink">{s.label}</span>
            <span className="text-ink-muted">{stateText(s)}</span>
          </li>
        ))}
      </ul>
      {problems.length > 0 && (
        <div className="rounded-md border border-warn/30 bg-warn/10 px-3 py-2 text-[13px] text-ink-soft">
          {problems.map((s) => (
            <p key={s.id}>
              <b className="text-warn">{s.label}:</b> {s.message}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

/* ---------- Summary counts ---------- */

export function SummaryCards() {
  const data = useData()
  const { pid } = useUi()
  const s = summary(data, new Date(), pid || undefined)
  const tiles: { n: number; label: string; tone?: 'bad' | 'warn' | 'brand' }[] = [
    { n: s.checkIns, label: 'Check-ins today' },
    { n: s.checkOuts, label: 'Check-outs today' },
    { n: s.open, label: 'Open requests', tone: 'brand' },
    { n: s.overdue, label: 'Overdue', tone: 'bad' },
    { n: s.review, label: 'AI needs a check', tone: 'warn' },
    { n: s.noCleaner, label: 'Turnovers without a cleaner', tone: 'bad' },
  ]
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {tiles.map((t) => (
        <li key={t.label} className="card px-4 py-3">
          <div
            className={clsx(
              'font-display text-[28px] font-extrabold leading-none',
              t.n > 0 && t.tone === 'bad' && 'text-bad',
              t.n > 0 && t.tone === 'warn' && 'text-warn',
              t.n > 0 && t.tone === 'brand' && 'text-brand-text',
            )}
          >
            {t.n}
          </div>
          <div className="mt-1.5 text-[13px] text-ink-muted">{t.label}</div>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Cleaning ---------- */

export function CleaningBadge({ task }: { task?: CleaningTask }) {
  if (!task) return <Badge>No cleaning job found</Badge>
  const map: Record<CleaningTask['status'], [Tone, string]> = {
    done: ['ok', 'Cleaned'],
    in_progress: ['info', 'Cleaning now'],
    assigned: ['warn', 'Assigned'],
    unassigned: ['bad', 'No cleaner'],
    unknown: ['neutral', 'Unknown'],
  }
  const [tone, label] = map[task.status]
  return (
    <Badge tone={tone} title={task.note}>
      {label}
      {task.cleaner ? ` · ${task.cleaner}` : ''}
    </Badge>
  )
}

/* ---------- Arrivals & departures ---------- */

function MoveRow({ m }: { m: Move }) {
  const data = useData()
  const ui = useUi()
  const task = cleaningFor(data, m.stay.pid, m.at)
  const reqs = data.requests.filter((r) => r.status === 'open' && r.stayId === m.stay.id)
  return (
    <li className="flex flex-col gap-1.5 border-b border-line py-3 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-ink">
            <span className="tabular-nums">{fmtTime(m.at)}</span> · {m.stay.guest}
            <span className="font-normal text-ink-muted"> · {m.stay.guests} guest{m.stay.guests > 1 ? 's' : ''}</span>
          </div>
          <div className="text-[13px] text-ink-muted">
            {m.stay.pid} · {propName(data, m.stay.pid)} · {m.stay.channel}
          </div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => ui.openAdd({ pid: m.stay.pid, stayId: m.stay.id })}
          aria-label={`Add request for ${m.stay.guest}`}
          title="Add request for this guest"
        >
          <Plus size={14} /> Request
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <CleaningBadge task={task} />
        {task && <span className="text-[12px] text-ink-muted">{task.note}</span>}
      </div>
      {reqs.length > 0 && (
        <ul className="flex flex-col gap-1">
          {reqs.map((r) => (
            <li key={r.id}>
              <button onClick={() => ui.openRequest(r.id)} className="text-left text-[13px] text-brand-text hover:underline">
                • {r.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function MovesPanel() {
  const data = useData()
  const { pid } = useUi()
  const now = new Date()
  const days = [
    { label: 'Today', moves: movesOn(data, now, pid || undefined) },
    { label: 'Tomorrow', moves: movesOn(data, addDays(now, 1), pid || undefined) },
  ]
  const cols = [
    { kind: 'in' as const, title: 'Check-ins', Icon: LogIn },
    { kind: 'out' as const, title: 'Check-outs', Icon: LogOut },
  ]
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
      {cols.map(({ kind, title, Icon }) => (
        <section key={kind} className="card px-4 pb-1 pt-3" aria-label={title}>
          <h3 className="flex items-center gap-2 font-semibold">
            <Icon size={16} className="text-brand-text" aria-hidden /> {title}
          </h3>
          {days.map((d) => {
            const list = d.moves.filter((m) => m.kind === kind)
            return (
              <div key={d.label} className="mt-2">
                <div className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">{d.label}</div>
                {list.length ? (
                  <ul>
                    {list.map((m) => (
                      <MoveRow key={m.stay.id + m.kind} m={m} />
                    ))}
                  </ul>
                ) : (
                  <p className="py-3 text-ink-muted">None</p>
                )}
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}

