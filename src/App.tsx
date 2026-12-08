import { useEffect, useRef } from 'react'
import { AddRequestModal } from './components/AddRequestModal'
import { SyncStrip } from './components/Panels'
import { RequestDrawer } from './components/RequestDrawer'
import { TopBar } from './components/TopBar'
import { Button } from './components/ui'
import { StoreProvider, useOps } from './data/store'
import { UiProvider, useUi } from './ui-state'
import { PropertiesView } from './views/PropertiesView'
import { RequestsView } from './views/RequestsView'
import { TodayView } from './views/TodayView'

/** "N" anywhere (outside a field or dialog) opens Add request. */
function useAddShortcut() {
  const ui = useUi()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return
      e.preventDefault()
      ui.openAdd({ pid: ui.pid || undefined })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ui])
}

/** Shown as a popover so it sits above an open drawer or modal (both live in the top layer). */
function Toast() {
  const ui = useUi()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !ui.toast) return
    // Re-show so it stacks above any dialog opened since.
    if (el.matches(':popover-open')) el.hidePopover()
    el.showPopover()
  }, [ui.toast])
  if (!ui.toast) return null
  const { text, undo } = ui.toast
  return (
    <div
      ref={ref}
      popover="manual"
      role="status"
      style={{ inset: 'auto auto 20px 50%', margin: 0 }}
      className="max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-3 rounded-lg border-0 bg-ink px-4 py-2.5 text-[14px] text-card shadow-pop [animation:toast-in_.18s_ease-out] [&:popover-open]:flex"
    >
      <span className="truncate">{text}</span>
      {undo && (
        <button className="font-semibold text-brand hover:underline" onClick={() => (undo(), ui.dismissToast())}>
          Undo
        </button>
      )}
    </div>
  )
}

function Shell() {
  const ops = useOps()
  const ui = useUi()
  useAddShortcut()
  if (!ops.data) return <p className="p-8 text-ink-muted">Loading…</p>

  return (
    <>
      <TopBar />
      <main className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-5 sm:px-6">
        <SyncStrip />
        {ui.tab === 'today' && <TodayView />}
        {ui.tab === 'requests' && <RequestsView />}
        {ui.tab === 'properties' && <PropertiesView />}
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[12px] text-ink-muted">
          <span>
            Sample data, not yet connected to Hospitable, LINE, Turno, Notion or Supabase. This version only reads information and tracks
            requests. It never replies to guests or changes Turno jobs.
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (confirm('Reset to the sample data? Requests you added or changed in this browser will be lost.')) ops.reset()
            }}
          >
            Reset sample data
          </Button>
        </footer>
      </main>
      <RequestDrawer />
      <AddRequestModal />
      <Toast />
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <UiProvider>
        <Shell />
      </UiProvider>
    </StoreProvider>
  )
}
