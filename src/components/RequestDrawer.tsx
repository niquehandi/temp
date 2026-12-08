import { AlertTriangle, BookOpen, ExternalLink, History, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { fmtDate, fmtDayTime, fmtTime, fromLocalInput, propName, toLocalInput, upcomingStays } from '../data/selectors'
import { useData, useOps, type RequestPatch } from '../data/store'
import { CHANNEL_LABEL, SOURCE_LABEL, type HistoryAction, type OpsRequest } from '../data/types'
import { useUi } from '../ui-state'
import { SourceBadge, UrgencyBadge } from './RequestRow'
import { Badge, Button, Drawer, Field } from './ui'

const DISMISS_REASONS = ['Not a request (AI mistake)', 'Duplicate', 'Guest cancelled or changed plans', 'Other']

const ACTION_LABEL: Record<HistoryAction, string> = {
  created: 'Created',
  edited: 'Edited',
  assigned: 'Assignment',
  done: 'Marked done',
  dismissed: 'Dismissed',
  reopened: 'Reopened',
  reviewed: 'AI result checked',
  updated_by_ai: 'Updated by AI',
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 py-1.5">
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

export function RequestDrawer() {
  const ui = useUi()
  const { data } = useOps()
  const r = data?.requests.find((x) => x.id === ui.selected)
  return (
    <Drawer open={!!r} onClose={ui.closeRequest} label={r ? `Request: ${r.title}` : 'Request'}>
      {r && <DrawerBody key={r.id} r={r} />}
    </Drawer>
  )
}

type Mode = 'view' | 'done' | 'dismiss' | 'edit'

function DrawerBody({ r }: { r: OpsRequest }) {
  const data = useData()
  const ops = useOps()
  const ui = useUi()
  const [mode, setMode] = useState<Mode>('view')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState(DISMISS_REASONS[0])

  const stay = data.stays.find((s) => s.id === r.stayId)
  const notes = data.kb.filter((k) => k.pid === r.pid)
  const open = r.status === 'open'

  const finish = (text: string) => {
    setMode('view')
    setNote('')
    ui.notify(text)
  }

  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold text-ink-muted">
            {r.id} · {r.pid} · {propName(data, r.pid)}
          </div>
          <h2 className="font-display text-[19px] font-bold leading-snug">{r.title}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <UrgencyBadge r={r} />
            <SourceBadge r={r} />
            {open && r.needsReview && (
              <Badge tone="warn">
                <AlertTriangle size={12} /> Check AI
              </Badge>
            )}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={ui.closeRequest} aria-label="Close">
          <X size={18} />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {open && r.needsReview && mode === 'view' && (
          <div className="mb-4 rounded-md border border-warn/30 bg-warn/10 p-3">
            <p className="text-[13px] text-ink-soft">
              <b className="text-warn">AI is unsure.</b> {r.needsReview.reason}
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => (ops.confirmReview(r.id), ui.notify('Marked as checked'))}>
                Looks right
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setMode('edit')}>
                Fix it
              </Button>
            </div>
          </div>
        )}

        {mode === 'edit' ? (
          <EditForm r={r} onDone={(changed) => finish(changed ? 'Request updated' : 'No changes')} onCancel={() => setMode('view')} />
        ) : (
          <>
            <dl className="mb-4">
              <Row label="Needed by">
                <span className="font-semibold">{fmtDayTime(r.neededBy)}</span>
              </Row>
              <Row label="Asked by">
                {r.requester.name} <span className="text-ink-muted">({r.requester.type})</span>
              </Row>
              {stay && (
                <Row label="Stay">
                  {stay.guest} · {fmtDayTime(stay.checkIn)} → {fmtDayTime(stay.checkOut)}
                  <span className="text-ink-muted"> · {stay.guests} guests · {stay.channel}</span>
                </Row>
              )}
              <Row label="Assigned to">
                <select
                  aria-label="Assigned to"
                  className="input h-8 w-auto py-0"
                  value={r.assignee ?? ''}
                  onChange={(e) => ops.assign(r.id, e.target.value || undefined)}
                >
                  <option value="">Unassigned</option>
                  {data.staff.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Row>
              {r.details && <Row label="Notes">{r.details}</Row>}
            </dl>

            <section className="mb-4">
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                {r.source === 'manual' ? 'What they said' : 'Original message'}
              </h3>
              {r.originalMessage ? (
                <blockquote className="rounded-md border-l-4 border-brand bg-sunken px-4 py-3">
                  <p className="whitespace-pre-wrap">“{r.originalMessage.text}”</p>
                  <footer className="mt-2 flex flex-wrap items-center gap-x-3 text-[12px] text-ink-muted">
                    <span>
                      {r.source === 'manual'
                        ? `Received by ${r.channel ? CHANNEL_LABEL[r.channel] : 'other channel'}, logged by ${r.createdBy}`
                        : `${SOURCE_LABEL[r.source]} · ${fmtDate(r.originalMessage.sentAt)} ${fmtTime(r.originalMessage.sentAt)}`}
                    </span>
                    {r.originalMessage.link && (
                      <a
                        href={r.originalMessage.link}
                        onClick={(e) => e.preventDefault()}
                        title="Opens the chat once the source is connected"
                        className="inline-flex items-center gap-1 font-semibold text-brand-text hover:underline"
                      >
                        Open in {SOURCE_LABEL[r.source]} <ExternalLink size={12} />
                      </a>
                    )}
                  </footer>
                </blockquote>
              ) : (
                <p className="text-ink-muted">No message recorded.</p>
              )}
              {r.photo && (
                <img src={r.photo} alt={`Photo attached to “${r.title}”`} className="mt-3 max-h-72 rounded-md border border-line object-contain" />
              )}
            </section>

            {notes.length > 0 && (
              <section className="mb-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                  <BookOpen size={13} /> Property notes
                </h3>
                <ul className="flex flex-col gap-1.5 rounded-md border border-line p-3 text-[13px]">
                  {notes.map((k) => (
                    <li key={k.id}>
                      <b>{k.title}:</b> <span className="text-ink-soft">{k.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
                <History size={13} /> History
              </h3>
              <ol className="flex flex-col gap-2 border-l-2 border-line pl-4">
                {[...r.history].reverse().map((h, i) => (
                  <li key={i} className="text-[13px]">
                    <b>{ACTION_LABEL[h.action]}</b> by {h.by}
                    <span className="text-ink-muted"> · {fmtDayTime(h.at)}</span>
                    {h.note && <div className="text-ink-soft">{h.note}</div>}
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </div>

      {mode !== 'edit' && (
        <footer className="border-t border-line bg-sunken/60 px-5 py-3">
          {mode === 'done' && (
            <form className="flex flex-col gap-2" onSubmit={(e) => (e.preventDefault(), ops.markDone(r.id, note), finish('Marked done'))}>
              <Field label="Note (optional)">
                {(id) => <input id={id} autoFocus className="input" placeholder="e.g. Extra bed set up in the living room" value={note} onChange={(e) => setNote(e.target.value)} />}
              </Field>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setMode('view')}>Cancel</Button>
                <Button variant="primary" type="submit">Mark done</Button>
              </div>
            </form>
          )}
          {mode === 'dismiss' && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => (e.preventDefault(), ops.dismiss(r.id, [reason, note.trim()].filter(Boolean).join(': ')), finish('Request dismissed'))}
            >
              <Field label="Why dismiss it?">
                {(id) => (
                  <select id={id} className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
                    {DISMISS_REASONS.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                )}
              </Field>
              <input aria-label="Extra detail" className="input" placeholder="Extra detail (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setMode('view')}>Cancel</Button>
                <Button variant="danger" type="submit">
                  Dismiss
                </Button>
              </div>
            </form>
          )}
          {mode === 'view' && (
            <div className="flex flex-wrap justify-end gap-2">
              {open ? (
                <>
                  <Button variant="ghost" onClick={() => setMode('edit')}>Edit</Button>
                  <Button variant="danger" onClick={() => setMode('dismiss')}>Dismiss</Button>
                  <Button variant="primary" onClick={() => setMode('done')}>Mark done</Button>
                </>
              ) : (
                <Button variant="primary" onClick={() => (ops.reopen(r.id), finish('Request reopened'))}>Reopen</Button>
              )}
            </div>
          )}
        </footer>
      )}
    </>
  )
}

function EditForm({ r, onDone, onCancel }: { r: OpsRequest; onDone: (changed: boolean) => void; onCancel: () => void }) {
  const data = useData()
  const ops = useOps()
  const [title, setTitle] = useState(r.title)
  const [details, setDetails] = useState(r.details ?? '')
  const [needed, setNeeded] = useState(toLocalInput(r.neededBy))
  const [pid, setPid] = useState(r.pid)
  const [stayId, setStayId] = useState(r.stayId ?? '')
  const stays = upcomingStays(data, pid, new Date(0))

  const save = () => {
    const patch: RequestPatch = {}
    const changed: string[] = []
    if (title.trim() && title.trim() !== r.title) (patch.title = title.trim()), changed.push(`title: “${title.trim()}”`)
    if (details.trim() !== (r.details ?? '')) (patch.details = details.trim() || undefined), changed.push('notes')
    if (needed && fromLocalInput(needed) !== r.neededBy) (patch.neededBy = fromLocalInput(needed)), changed.push(`needed by ${fmtDayTime(fromLocalInput(needed))}`)
    if (pid !== r.pid) (patch.pid = pid), changed.push(`property ${pid}`)
    if ((stayId || undefined) !== r.stayId) {
      patch.stayId = stayId || undefined
      const st = data.stays.find((s) => s.id === stayId)
      if (st) patch.requester = { type: 'guest', name: st.guest }
      changed.push('linked stay')
    }
    if (changed.length) ops.editRequest(r.id, patch, `Changed ${changed.join(', ')}`)
    onDone(changed.length > 0)
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <Field label="What is needed" required>
        {(id) => <input id={id} required className="input" value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Needed by" required>
          {(id) => <input id={id} required type="datetime-local" className="input" value={needed} onChange={(e) => setNeeded(e.target.value)} />}
        </Field>
        <Field label="Property">
          {(id) => (
            <select id={id} className="input" value={pid} onChange={(e) => (setPid(e.target.value), setStayId(''))}>
              {data.properties.map((p) => (
                <option key={p.pid} value={p.pid}>
                  {p.pid} · {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <Field label="Linked stay">
        {(id) => (
          <select id={id} className="input" value={stayId} onChange={(e) => setStayId(e.target.value)}>
            <option value="">None (owner or general)</option>
            {stays.map((s) => (
              <option key={s.id} value={s.id}>
                {s.guest} · in {fmtDayTime(s.checkIn)}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Notes">
        {(id) => <textarea id={id} rows={3} className="input" value={details} onChange={(e) => setDetails(e.target.value)} />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="primary" type="submit">Save changes</Button>
      </div>
    </form>
  )
}
