import clsx from 'clsx'
import { Plus } from 'lucide-react'
import { summary } from '../data/selectors'
import { useData, useOps } from '../data/store'
import { useUi, type Tab } from '../ui-state'
import { Button } from './ui'

export function TopBar() {
  const data = useData()
  const ops = useOps()
  const ui = useUi()
  const s = summary(data, new Date(), ui.pid || undefined)
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'today', label: 'Today' },
    { id: 'requests', label: 'Requests', count: s.open },
    { id: 'properties', label: 'Properties' },
  ]

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-brand font-display text-[18px] font-extrabold text-white shadow-glow" aria-hidden>
            C
          </span>
          <div className="leading-tight">
            <div className="font-display text-[16px] font-extrabold tracking-tight">
              Coproperty <span className="font-semibold text-ink-muted">· Operations</span>
            </div>
            <div className="text-[12px] text-ink-muted">{today}</div>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select aria-label="Property" className="input h-9 w-auto py-0" value={ui.pid} onChange={(e) => ui.setPid(e.target.value)}>
            <option value="">All properties</option>
            {data.properties.map((p) => (
              <option key={p.pid} value={p.pid}>
                {p.pid} · {p.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-[13px] text-ink-muted">
            You are
            <select aria-label="You are" className="input h-9 w-auto py-0" value={ops.user} onChange={(e) => ops.setUser(e.target.value)}>
              {data.staff.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <Button variant="primary" onClick={() => ui.openAdd({ pid: ui.pid || undefined })} aria-keyshortcuts="N" title="Add request manually (N)">
            <Plus size={16} strokeWidth={2.5} /> Add request
            <kbd className="ml-1 hidden rounded border border-white/40 px-1 text-[11px] font-medium sm:inline">N</kbd>
          </Button>
        </div>

        <nav role="tablist" aria-label="Views" className="-mb-px flex w-full gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={ui.tab === t.id}
              onClick={() => ui.setTab(t.id)}
              className={clsx(
                'flex items-center gap-2 border-b-2 px-3 pb-2.5 pt-1 text-[14px] font-semibold',
                ui.tab === t.id ? 'border-brand text-ink' : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
              {t.count !== undefined && (
                <span className="rounded-full bg-brand/10 px-1.5 text-[12px] text-brand-text">{t.count}</span>
              )}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
