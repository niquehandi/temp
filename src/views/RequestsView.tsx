import clsx from 'clsx'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { byNeeded, propName, urgency } from '../data/selectors'
import { useData } from '../data/store'
import type { OpsRequest, RequestSource, RequestStatus } from '../data/types'
import { RequestRow } from '../components/RequestRow'
import { Empty } from '../components/ui'
import { useUi } from '../ui-state'

type When = 'any' | 'overdue' | 'today' | 'tomorrow' | 'week'

const lastChange = (r: OpsRequest) => r.history[r.history.length - 1]?.at ?? r.createdAt

export function RequestsView() {
  const data = useData()
  const ui = useUi()
  const [status, setStatus] = useState<RequestStatus | 'all'>('open')
  const [source, setSource] = useState<RequestSource | 'all'>('all')
  const [assignee, setAssignee] = useState('any')
  const [when, setWhen] = useState<When>('any')
  const [review, setReview] = useState(false)
  const [q, setQ] = useState('')

  const now = new Date()
  const term = q.trim().toLowerCase()
  const list = data.requests
    .filter((r) => !ui.pid || r.pid === ui.pid)
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => source === 'all' || r.source === source)
    .filter((r) => assignee === 'any' || (assignee === 'none' ? !r.assignee : r.assignee === assignee))
    .filter((r) => !review || !!r.needsReview)
    .filter((r) => {
      if (when === 'any') return true
      const u = urgency(r.neededBy, now)
      return when === 'week' ? u !== 'later' : u === when
    })
    .filter(
      (r) =>
        !term ||
        [r.title, r.details, r.requester.name, r.pid, propName(data, r.pid), r.originalMessage?.text]
          .filter(Boolean)
          .some((s) => s!.toLowerCase().includes(term)),
    )
    .sort((a, b) => (status === 'open' ? byNeeded(a, b) : lastChange(b).localeCompare(lastChange(a))))

  const counts = (s: RequestStatus) => data.requests.filter((r) => r.status === s && (!ui.pid || r.pid === ui.pid)).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Status" className="flex rounded-md border border-line bg-card p-0.5">
          {(
            [
              ['open', `Open · ${counts('open')}`],
              ['done', `Done · ${counts('done')}`],
              ['dismissed', `Dismissed · ${counts('dismissed')}`],
              ['all', 'All'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="tab"
              aria-selected={status === v}
              onClick={() => setStatus(v)}
              className={clsx(
                'rounded px-3 py-1.5 text-[13px] font-semibold',
                status === v ? 'bg-ink text-card' : 'text-ink-soft hover:bg-sunken',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search requests</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input className="input pl-9" placeholder="Search guest, item, PID, message…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Source" className="input w-auto" value={source} onChange={(e) => setSource(e.target.value as RequestSource | 'all')}>
          <option value="all">All sources</option>
          <option value="hospitable">Hospitable chats</option>
          <option value="line">LINE groups</option>
          <option value="manual">Added manually</option>
        </select>
        <select aria-label="Assignee" className="input w-auto" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="any">Anyone</option>
          <option value="none">Unassigned</option>
          {data.staff.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Needed by" className="input w-auto" value={when} onChange={(e) => setWhen(e.target.value as When)}>
          <option value="any">Any time</option>
          <option value="overdue">Overdue</option>
          <option value="today">Needed today</option>
          <option value="tomorrow">Needed tomorrow</option>
          <option value="week">Next 7 days</option>
        </select>
        <label className="flex items-center gap-2 rounded-md border border-line bg-card px-3 py-2 text-[13px] font-medium">
          <input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} className="accent-[rgb(var(--brand))]" />
          AI needs a check
        </label>
        <span className="ml-auto text-[13px] text-ink-muted">
          {list.length} request{list.length === 1 ? '' : 's'}
        </span>
      </div>
      {list.length ? (
        <ul className="flex flex-col gap-2">
          {list.map((r) => (
            <RequestRow key={r.id} r={r} showProperty={!ui.pid} />
          ))}
        </ul>
      ) : (
        <Empty>No requests match these filters.</Empty>
      )}
    </div>
  )
}
