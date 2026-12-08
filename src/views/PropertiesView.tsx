import { BookOpen, CalendarDays, Plus, Receipt, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { byNeeded, fmtDate, fmtDay, fmtDayTime, upcomingStays } from '../data/selectors'
import { useData } from '../data/store'
import type { ServiceCharge } from '../data/types'
import { CleaningBadge } from '../components/Panels'
import { RequestRow } from '../components/RequestRow'
import { Badge, Button } from '../components/ui'
import { useUi } from '../ui-state'

function Block({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <h4 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
        {icon} {title}
      </h4>
      {children}
    </div>
  )
}

function ChargeBadge({ c }: { c?: ServiceCharge }) {
  if (!c) return <Badge>No record</Badge>
  const amount = `฿${c.amountThb.toLocaleString('en-GB')}`
  if (c.status === 'paid') return <Badge tone="ok">Paid · {amount}</Badge>
  if (c.status === 'overdue') return <Badge tone="bad">Overdue since {c.due && fmtDate(c.due)} · {amount}</Badge>
  return <Badge tone="warn">Due {c.due && fmtDate(c.due)} · {amount}</Badge>
}

export function PropertiesView() {
  const data = useData()
  const ui = useUi()
  const props = data.properties.filter((p) => !ui.pid || p.pid === ui.pid)

  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {props.map((p) => {
        const open = data.requests.filter((r) => r.pid === p.pid && r.status === 'open').sort(byNeeded)
        const stays = upcomingStays(data, p.pid).slice(0, 3)
        const cleaning = data.cleaning.filter((c) => c.pid === p.pid).sort((a, b) => a.date.localeCompare(b.date))[0]
        return (
          <article key={p.pid} className="card flex flex-col gap-3 p-4">
            <header className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[12px] font-semibold text-brand-text">{p.pid}</div>
                <h3 className="font-display text-[17px] font-bold">{p.name}</h3>
                <div className="text-[13px] text-ink-muted">{p.area}</div>
              </div>
              <Button size="sm" onClick={() => ui.openAdd({ pid: p.pid })}>
                <Plus size={14} /> Request
              </Button>
            </header>

            <Block icon={null} title={`Open requests · ${open.length}`}>
              {open.length ? (
                <ul className="flex flex-col gap-2">
                  {open.map((r) => (
                    <RequestRow key={r.id} r={r} showProperty={false} />
                  ))}
                </ul>
              ) : (
                <p className="text-ink-muted">Nothing outstanding.</p>
              )}
            </Block>

            <Block icon={<CalendarDays size={13} />} title="Stays">
              {stays.length ? (
                <ul className="flex flex-col gap-1 text-[13px]">
                  {stays.map((s) => (
                    <li key={s.id} className="flex justify-between gap-2">
                      <span className="font-medium">{s.guest}</span>
                      <span className="text-ink-muted">
                        {fmtDayTime(s.checkIn)} → {fmtDayTime(s.checkOut)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink-muted">No upcoming stays.</p>
              )}
            </Block>

            <Block icon={<Sparkles size={13} />} title="Next cleaning (Turno)">
              {cleaning ? (
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <CleaningBadge task={cleaning} />
                  <span className="text-ink-muted">
                    {fmtDay(`${cleaning.date}T00:00`)} · {cleaning.note}
                  </span>
                </div>
              ) : (
                <p className="text-ink-muted">No cleaning scheduled.</p>
              )}
            </Block>

            <Block icon={<Receipt size={13} />} title="Service charge (Notion)">
              <ChargeBadge c={data.charges.find((c) => c.pid === p.pid)} />
            </Block>

            <Block icon={<BookOpen size={13} />} title="Property notes (knowledge base)">
              <ul className="flex flex-col gap-1.5 text-[13px]">
                {data.kb
                  .filter((k) => k.pid === p.pid)
                  .map((k) => (
                    <li key={k.id}>
                      <b>{k.title}:</b> <span className="text-ink-soft">{k.text}</span>
                    </li>
                  ))}
              </ul>
            </Block>
          </article>
        )
      })}
    </div>
  )
}
