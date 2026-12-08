import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

export type Tab = 'today' | 'requests' | 'properties'

/** Fields the Add-request form can start with (from a stay row or property card). */
export interface AddPrefill {
  pid?: string
  stayId?: string
}

export interface Toast {
  id: number
  text: string
  undo?: () => void
}

interface UiState {
  tab: Tab
  setTab(t: Tab): void
  pid: string
  setPid(pid: string): void
  addOpen: AddPrefill | null
  openAdd(prefill?: AddPrefill): void
  closeAdd(): void
  selected: string | null
  openRequest(id: string): void
  closeRequest(): void
  toast: Toast | null
  notify(text: string, undo?: () => void): void
  dismissToast(): void
}

const Ctx = createContext<UiState | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<Tab>('today')
  const [pid, setPid] = useState('')
  const [addOpen, setAddOpen] = useState<AddPrefill | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const notify = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), text, undo })
    timer.current = window.setTimeout(() => setToast(null), 6000)
  }, [])

  const value = useMemo<UiState>(
    () => ({
      tab,
      setTab,
      pid,
      setPid,
      addOpen,
      openAdd: (prefill = {}) => setAddOpen(prefill),
      closeAdd: () => setAddOpen(null),
      selected,
      openRequest: setSelected,
      closeRequest: () => setSelected(null),
      toast,
      notify,
      dismissToast: () => setToast(null),
    }),
    [tab, pid, addOpen, selected, toast, notify],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUi() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUi outside UiProvider')
  return v
}
