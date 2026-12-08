import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { dayKey } from './selectors'
import { sampleSource, type OpsDataSource } from './sources'
import { CHANNEL_LABEL, type DataSnapshot, type HistoryEntry, type OpsRequest } from './types'

const KEY = 'coprop-ops-dashboard-v1'
const source: OpsDataSource = sampleSource

interface State {
  data: DataSnapshot | null
  user: string
  /** Day the sample data was generated for; sample data is rebuilt each new day. */
  seededOn: string
}

type Action =
  | { type: 'load'; data: DataSnapshot; seededOn: string }
  | { type: 'put'; request: OpsRequest }
  | { type: 'user'; user: string }

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case 'load':
      return { ...state, data: a.data, seededOn: a.seededOn }
    case 'user':
      return { ...state, user: a.user }
    case 'put': {
      if (!state.data) return state
      const exists = state.data.requests.some((r) => r.id === a.request.id)
      const requests = exists
        ? state.data.requests.map((r) => (r.id === a.request.id ? a.request : r))
        : [...state.data.requests, a.request]
      return { ...state, data: { ...state.data, requests } }
    }
  }
}

function readSaved(): State | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as State
    return s.seededOn === dayKey(new Date()) ? s : { ...s, data: null }
  } catch {
    return null
  }
}

export type NewRequest = Omit<OpsRequest, 'id' | 'createdAt' | 'createdBy' | 'history' | 'status'>
export type RequestPatch = Partial<Pick<OpsRequest, 'title' | 'details' | 'neededBy' | 'pid' | 'stayId' | 'requester' | 'assignee'>>

interface Ops {
  data: DataSnapshot | null
  user: string
  setUser(user: string): void
  addRequest(r: NewRequest): OpsRequest
  editRequest(id: string, patch: RequestPatch, note?: string): void
  markDone(id: string, note?: string): void
  dismiss(id: string, reason: string): void
  reopen(id: string, note?: string): void
  assign(id: string, assignee?: string): void
  confirmReview(id: string, note?: string): void
  reset(): void
}

const Ctx = createContext<Ops | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, () => readSaved() ?? { data: null, user: 'Fon', seededOn: '' })
  const ref = useRef(state)
  ref.current = state

  const load = useCallback(async () => {
    const now = new Date()
    dispatch({ type: 'load', data: await source.load(now), seededOn: dayKey(now) })
  }, [])

  useEffect(() => {
    if (!state.data) void load()
  }, [state.data, load])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked: changes stay in memory */
    }
  }, [state])

  const ops = useMemo<Ops>(() => {
    const get = (id: string) => {
      const r = ref.current.data?.requests.find((x) => x.id === id)
      if (!r) throw new Error(`Unknown request ${id}`)
      return r
    }
    const entry = (action: HistoryEntry['action'], note?: string): HistoryEntry => ({
      at: new Date().toISOString(),
      by: ref.current.user,
      action,
      note: note?.trim() || undefined,
    })
    const put = (request: OpsRequest) => {
      dispatch({ type: 'put', request })
      void source.saveRequest(request)
    }
    const change = (id: string, patch: Partial<OpsRequest>, h: HistoryEntry) => {
      const r = get(id)
      put({ ...r, ...patch, history: [...r.history, h] })
    }

    return {
      data: state.data,
      user: state.user,
      setUser: (user) => dispatch({ type: 'user', user }),
      addRequest: (input) => {
        const now = new Date().toISOString()
        const { user } = ref.current
        const how = input.source === 'manual' && input.channel ? `Added manually · ${CHANNEL_LABEL[input.channel]}` : 'Added'
        const history: HistoryEntry[] = [{ at: now, by: user, action: 'created', note: how }]
        if (input.assignee) history.push({ at: now, by: user, action: 'assigned', note: `Assigned to ${input.assignee}` })
        const request: OpsRequest = {
          ...input,
          id: `M-${Date.now().toString(36).toUpperCase()}`,
          status: 'open',
          createdBy: user,
          createdAt: now,
          history,
        }
        put(request)
        return request
      },
      editRequest: (id, patch, note) => change(id, patch, entry('edited', note)),
      markDone: (id, note) => change(id, { status: 'done' }, entry('done', note)),
      dismiss: (id, reason) => change(id, { status: 'dismissed' }, entry('dismissed', reason)),
      reopen: (id, note) => change(id, { status: 'open' }, entry('reopened', note)),
      assign: (id, assignee) =>
        change(id, { assignee }, entry('assigned', assignee ? `Assigned to ${assignee}` : 'Unassigned')),
      confirmReview: (id, note) => change(id, { needsReview: undefined }, entry('reviewed', note || 'Checked by staff')),
      reset: () => void load(),
    }
  }, [state.data, state.user, load])

  return <Ctx.Provider value={ops}>{children}</Ctx.Provider>
}

export function useOps() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useOps outside StoreProvider')
  return v
}

/** Data, once loaded. Only use below the loading gate in App. */
export function useData() {
  const { data } = useOps()
  if (!data) throw new Error('data not loaded')
  return data
}
