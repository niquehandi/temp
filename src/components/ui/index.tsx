import clsx from 'clsx'
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-[14px]',
        variant === 'primary' && 'bg-[rgb(var(--brand-strong))] text-white shadow-sm hover:bg-[rgb(var(--brand))]',
        variant === 'secondary' && 'border border-line bg-card text-ink hover:bg-sunken',
        variant === 'ghost' && 'text-ink-soft hover:bg-sunken hover:text-ink',
        variant === 'danger' && 'border border-bad/40 bg-card text-bad hover:bg-bad/10',
        className,
      )}
    />
  )
}

export type Tone = 'neutral' | 'brand' | 'bad' | 'warn' | 'ok' | 'info'

const toneClass: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-soft border-line',
  brand: 'bg-brand/10 text-brand-text border-brand/30',
  bad: 'bg-bad/10 text-bad border-bad/30',
  warn: 'bg-warn/10 text-warn border-warn/30',
  ok: 'bg-ok/10 text-ok border-ok/30',
  info: 'bg-info/10 text-info border-info/30',
}

export function Badge({ tone = 'neutral', children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-semibold leading-4', toneClass[tone], className)}
    >
      {children}
    </span>
  )
}

export function Field({ label, hint, children, required }: { label: string; hint?: string; children: (id: string) => ReactNode; required?: boolean }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-ink-soft">
        {label}
        {required && <span className="text-brand-text"> *</span>}
      </label>
      {children(id)}
      {hint && <p className="text-[12px] text-ink-muted">{hint}</p>}
    </div>
  )
}

/** Native <dialog>: focus trap, Esc and top layer for free. */
function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.showModal()
      // showModal focuses the first control (the close button); prefer the one the content asks for.
      d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    }
    if (!open && d.open) d.close()
  }, [open])
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const onCancel = (e: Event) => {
      e.preventDefault()
      onClose()
    }
    d.addEventListener('cancel', onCancel)
    return () => d.removeEventListener('cancel', onCancel)
  }, [onClose])
  return ref
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useDialog(open, onClose)
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="modal m-auto w-[min(640px,calc(100vw-24px))]"
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden rounded-xl border border-line bg-card shadow-pop">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-display text-[17px] font-bold">{title}</h2>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
              <X size={18} />
            </Button>
          </header>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <footer className="flex justify-end gap-2 border-t border-line bg-sunken/60 px-5 py-3">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}

export function Drawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useDialog(open, onClose)
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className="drawer m-0 ml-auto h-dvh w-[min(560px,100vw)]"
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {open && <div className="flex h-full flex-col overflow-hidden border-l border-line bg-card shadow-pop">{children}</div>}
    </dialog>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-ink-muted">{children}</div>
}

export function Avatar({ name }: { name: string }) {
  return (
    <span
      title={name}
      className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-card"
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}
