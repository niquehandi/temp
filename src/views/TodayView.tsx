import { Plus } from 'lucide-react'
import { byNeeded, urgency } from '../data/selectors'
import { useData } from '../data/store'
import { MovesPanel, SummaryCards } from '../components/Panels'
import { RequestRow } from '../components/RequestRow'
import { Button, Empty } from '../components/ui'
import { useUi } from '../ui-state'

export function TodayView() {
  const data = useData()
  const ui = useUi()
  const now = new Date()
  const open = data.requests.filter((r) => r.status === 'open' && (!ui.pid || r.pid === ui.pid)).sort(byNeeded)
  const groups = [
    { label: 'Overdue and due today', items: open.filter((r) => ['overdue', 'today'].includes(urgency(r.neededBy, now))) },
    { label: 'Tomorrow', items: open.filter((r) => urgency(r.neededBy, now) === 'tomorrow') },
    { label: 'Later', items: open.filter((r) => ['soon', 'later'].includes(urgency(r.neededBy, now))) },
  ]

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="open-h">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 id="open-h" className="h-section">
                Open requests
              </h2>
              <p className="text-[13px] text-ink-muted">
                From guest chats, LINE groups and requests staff added by hand. Soonest first.
              </p>
            </div>
            <Button size="sm" onClick={() => ui.openAdd({ pid: ui.pid || undefined })}>
              <Plus size={14} /> Add
            </Button>
          </div>
          {open.length === 0 ? (
            <Empty>Nothing outstanding. 🎉</Empty>
          ) : (
            <div className="flex flex-col gap-5">
              {groups
                .filter((g) => g.items.length)
                .map((g) => (
                  <div key={g.label}>
                    <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                      {g.label} · {g.items.length}
                    </h3>
                    <ul className="flex flex-col gap-2">
                      {g.items.map((r) => (
                        <RequestRow key={r.id} r={r} showProperty={!ui.pid} />
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          )}
        </section>
        <section aria-labelledby="moves-h">
          <h2 id="moves-h" className="h-section mb-3">
            Arrivals &amp; departures
          </h2>
          <MovesPanel />
        </section>
      </div>
    </div>
  )
}
