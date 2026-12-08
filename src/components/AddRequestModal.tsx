import clsx from 'clsx'
import { Image as ImageIcon, Mail, MessageCircle, MessagesSquare, Phone, Trash2, User } from 'lucide-react'
import { useState } from 'react'
import { fmtDayTime, fromLocalInput, toLocalInput, upcomingStays } from '../data/selectors'
import { useData, useOps } from '../data/store'
import { CHANNEL_LABEL, type ManualChannel, type Requester } from '../data/types'
import { useUi, type AddPrefill } from '../ui-state'
import { Button, Field, Modal } from './ui'

const CHANNELS: { id: ManualChannel; Icon: typeof Phone }[] = [
  { id: 'phone', Icon: Phone },
  { id: 'whatsapp', Icon: MessageCircle },
  { id: 'photo', Icon: ImageIcon },
  { id: 'email', Icon: Mail },
  { id: 'in_person', Icon: User },
  { id: 'other', Icon: MessagesSquare },
]

/** Shrink a photo so it fits comfortably in browser storage. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.8))
    }
    img.onerror = () => (URL.revokeObjectURL(url), reject(new Error('Could not read that image')))
    img.src = url
  })
}

/** Default "needed by": the stay's check-in if still ahead, otherwise two hours from now. */
function defaultNeeded(checkIn?: string) {
  const now = Date.now()
  if (checkIn && new Date(checkIn).getTime() > now) return toLocalInput(checkIn)
  const d = new Date(now + 2 * 3_600_000)
  d.setMinutes(0, 0, 0)
  return toLocalInput(d.toISOString())
}

export function AddRequestModal() {
  const ui = useUi()
  return (
    <Modal
      open={!!ui.addOpen}
      onClose={ui.closeAdd}
      title="Add request manually"
      footer={
        <>
          <Button variant="ghost" onClick={ui.closeAdd}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="add-request">
            Add to open requests
          </Button>
        </>
      }
    >
      {ui.addOpen && <AddForm prefill={ui.addOpen} />}
    </Modal>
  )
}

function AddForm({ prefill }: { prefill: AddPrefill }) {
  const data = useData()
  const ops = useOps()
  const ui = useUi()

  const [pid, setPid] = useState(prefill.pid ?? '')
  const stays = pid ? upcomingStays(data, pid) : []
  // Most manual requests come from guests: link to the given stay, else the property's next stay.
  const firstStay = prefill.stayId ? data.stays.find((s) => s.id === prefill.stayId) : stays[0]
  /** stay id, or 'owner' / 'other' */
  const [who, setWho] = useState<string>(firstStay?.id ?? (pid ? 'owner' : ''))
  const [name, setName] = useState('')
  const [title, setTitle] = useState('')
  const [needed, setNeeded] = useState(defaultNeeded(firstStay?.checkIn))
  const [neededTouched, setNeededTouched] = useState(false)
  const [channel, setChannel] = useState<ManualChannel>('phone')
  const [message, setMessage] = useState('')
  const [photo, setPhoto] = useState<string>()
  const [photoErr, setPhotoErr] = useState('')
  const [assignee, setAssignee] = useState('')
  const [error, setError] = useState('')

  const linkedStay = data.stays.find((s) => s.id === who)
  const linkedCheckIn = linkedStay && new Date(linkedStay.checkIn).getTime() > Date.now()

  const chooseWho = (v: string) => {
    setWho(v)
    const st = data.stays.find((s) => s.id === v)
    if (!neededTouched) setNeeded(defaultNeeded(st?.checkIn))
  }

  const choosePid = (v: string) => {
    setPid(v)
    const next = v ? upcomingStays(data, v)[0] : undefined
    chooseWho(next?.id ?? (v ? 'owner' : ''))
  }

  const submit = () => {
    if (!pid) return setError('Choose the property this request is for.')
    if (!title.trim()) return setError('Say what is needed.')
    if (!needed) return setError('Set when it is needed by.')
    const stay = data.stays.find((s) => s.id === who)
    const requester: Requester = stay
      ? { type: 'guest', name: stay.guest }
      : who === 'owner'
        ? { type: 'owner', name: name.trim() || 'Owner' }
        : { type: 'other', name: name.trim() || 'Not recorded' }
    const r = ops.addRequest({
      pid,
      stayId: stay?.id,
      requester,
      title: title.trim(),
      neededBy: fromLocalInput(needed),
      source: 'manual',
      channel,
      originalMessage: message.trim() ? { text: message.trim(), sentAt: new Date().toISOString() } : undefined,
      photo,
      assignee: assignee || undefined,
    })
    ui.closeAdd()
    ui.notify(`Added to open requests: ${r.title}`, () => ops.dismiss(r.id, 'Added by mistake (undo)'))
  }

  return (
    <form
      id="add-request"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <p className="text-[13px] text-ink-muted">
        For requests the AI can’t see: phone calls, WhatsApp, photos, things said in person. It joins the same open list and is tracked
        the same way.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Property" required>
          {(id) => (
            <select id={id} data-autofocus={!pid || undefined} className="input" value={pid} onChange={(e) => choosePid(e.target.value)}>
              <option value="">Choose a PID…</option>
              {data.properties.map((p) => (
                <option key={p.pid} value={p.pid}>
                  {p.pid} · {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Who asked">
          {(id) => (
            <select id={id} className="input" value={who} disabled={!pid} onChange={(e) => chooseWho(e.target.value)}>
              {!pid && <option value="">Choose a property first</option>}
              {stays.map((s) => (
                <option key={s.id} value={s.id}>
                  Guest · {s.guest} (in {fmtDayTime(s.checkIn)})
                </option>
              ))}
              {pid && <option value="owner">Owner</option>}
              {pid && <option value="other">Someone else</option>}
            </select>
          )}
        </Field>
      </div>

      {(who === 'owner' || who === 'other') && (
        <Field label={who === 'owner' ? 'Owner name' : 'Their name'}>
          {(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional" />}
        </Field>
      )}

      <Field label="What is needed" required>
        {(id) => (
          <input
            id={id}
            data-autofocus={!!pid || undefined}
            className="input"
            placeholder="e.g. Extra pillow and blanket"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Needed by" required hint={linkedCheckIn && !neededTouched ? 'Set to the guest’s check-in' : undefined}>
          {(id) => (
            <input
              id={id}
              type="datetime-local"
              className="input"
              value={needed}
              onChange={(e) => (setNeeded(e.target.value), setNeededTouched(true))}
            />
          )}
        </Field>
        <Field label="Assign to">
          {(id) => (
            <select id={id} className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {data.staff.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold text-ink-soft">How did it come in?</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CHANNELS.map(({ id, Icon }) => (
            <label
              key={id}
              className={clsx(
                'flex cursor-pointer flex-col items-center gap-1 rounded-md border px-2 py-2 text-[12px] font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand',
                channel === id ? 'border-brand bg-brand/10 text-brand-text' : 'border-line text-ink-soft hover:bg-sunken',
              )}
            >
              <input type="radio" name="channel" value={id} checked={channel === id} onChange={() => setChannel(id)} className="sr-only" />
              <Icon size={18} aria-hidden />
              {CHANNEL_LABEL[id]}
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Their message or what they said" hint="Paste the WhatsApp text or note down the call. Shown with the request as the original message.">
        {(id) => <textarea id={id} rows={3} className="input" value={message} onChange={(e) => setMessage(e.target.value)} />}
      </Field>

      <Field label="Photo (optional)">
        {(id) =>
          photo ? (
            <div className="flex items-start gap-3">
              <img src={photo} alt="Attached photo preview" className="h-24 rounded-md border border-line object-cover" />
              <Button size="sm" variant="ghost" onClick={() => setPhoto(undefined)}>
                <Trash2 size={14} /> Remove
              </Button>
            </div>
          ) : (
            <input
              id={id}
              type="file"
              accept="image/*"
              className="text-[13px] file:mr-3 file:rounded-md file:border file:border-line file:bg-card file:px-3 file:py-1.5 file:font-semibold file:text-ink"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                try {
                  setPhoto(await readPhoto(f))
                  setPhotoErr('')
                  if (channel === 'phone') setChannel('photo')
                } catch (err) {
                  setPhotoErr((err as Error).message)
                }
              }}
            />
          )
        }
      </Field>
      {photoErr && <p className="text-[13px] text-bad">{photoErr}</p>}

      {error && (
        <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-[13px] font-medium text-bad">
          {error}
        </p>
      )}
    </form>
  )
}
