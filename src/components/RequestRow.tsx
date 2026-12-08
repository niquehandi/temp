import clsx from 'clsx'
import { AlertTriangle, Check, Image as ImageIcon, Mail, MessageCircle, MessagesSquare, Phone, User, Users } from 'lucide-react'
import { fmtAgo, fmtDayTime, propName, urgencyLabel, type Urgency } from '../data/selectors'
import { useData, useOps } from '../data/store'
import { CHANNEL_LABEL, type ManualChannel, type OpsRequest } from '../data/types'
import { useUi } from '../ui-state'
import { Avatar, Badge, type Tone } from './ui'

export const urgencyTone: Record<Urgency, Tone> = {
  overdue: 'bad',
  today: 'brand',
  tomorrow: 'warn',
  soon: 'neutral',
  later: 'neutral',
}

const channelIcon: Record<ManualChannel, typeof Phone> = {
  phone: Phone,
  whatsapp: MessageCircle,
  photo: ImageIcon,
  email: Mail,
  in_person: User,
  other: MessagesSquare,
}

export function SourceBadge({ r }: { r: OpsRequest }) {
  if (r.source === 'manual') {
    const Icon = r.channel ? channelIcon[r.channel] : MessagesSquare
    return (
      <Badge tone="info" title={`Added by ${r.createdBy}`}>
        <Icon size={12} aria-hidden />
        Manual{r.channel ? ` · ${CHANNEL_LABEL[r.channel]}` : ''}
      </Badge>
    )
  }
  if (r.source === 'line') return <Badge tone="ok">LINE group</Badge>
  return <Badge>Hospitable</Badge>
}

export function UrgencyBadge({ r }: { r: OpsRequest }) {
  if (r.status === 'done') return <Badge tone="ok">Done</Badge>
  if (r.status === 'dismissed') return <Badge>Dismissed</Badge>
  const { u, text } = urgencyLabel(r.neededBy)
  return <Badge tone={urgencyTone[u]}>{text}</Badge>
}

export function RequestRow({ r, showProperty = true }: { r: OpsRequest; showProperty?: boolean }) {
  const data = useData()
  const ops = useOps()
  const ui = useUi()
  const open = r.status === 'open'
  const asked = r.originalMessage?.sentAt ?? r.createdAt

  const quickDone = () => {
    ops.markDone(r.id)
    ui.notify(`Marked done: ${r.title}`, () => ops.reopen(r.id, 'Undo'))
  }

  return (
    <li className={clsx('card flex items-start gap-3 p-3 transition-colors hover:border-ink-muted/50', !open && 'opacity-70')}>
      {open ? (
        <button
          onClick={quickDone}
          aria-label={`Mark “${r.title}” done`}
          title="Mark done"
          className="group mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-line text-transparent hover:border-ok hover:text-ok"
        >
          <Check size={14} strokeWidth={3} />
        </button>
      ) : (
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ok/15 text-ok" aria-hidden>
          <Check size={14} strokeWidth={3} />
        </span>
      )}

      <button onClick={() => ui.openRequest(r.id)} className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={clsx('font-semibold text-ink', !open && 'line-through decoration-ink-muted')}>{r.title}</span>
          <UrgencyBadge r={r} />
          {open && r.needsReview && (
            <Badge tone="warn" title={r.needsReview.reason}>
              <AlertTriangle size={12} aria-hidden /> Check AI
            </Badge>
          )}
          <SourceBadge r={r} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-muted">
          {showProperty && (
            <>
              <span className="font-medium text-ink-soft">{r.pid}</span>
              <span>· {propName(data, r.pid)} ·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1">
            {r.requester.type === 'owner' ? <Users size={12} aria-hidden /> : null}
            {r.requester.name}
          </span>
          <span>· asked {fmtAgo(asked)}</span>
          {!open && <span>· needed {fmtDayTime(r.neededBy)}</span>}
        </div>
      </button>

      {r.assignee ? <Avatar name={r.assignee} /> : <span className="hidden text-[12px] text-ink-muted sm:inline">Unassigned</span>}
    </li>
  )
}
