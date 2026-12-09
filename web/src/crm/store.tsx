'use client'
/** CRM state: who is logged in, the live snapshot (long poll), actions, toasts, language, and drawers in the URL. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { CrmState, GroupRow, StudentRow } from '@core/api'
import type { Lang, T } from '@core/types'
import { CRM, fill, type CrmText } from './text'

export type Staff = { id: string; role: 'admin' | 'teacher' | 'director'; teacher: string | null; name: T; title: T }
export type ActResult<D = Record<string, unknown>> = { ok: true; data: D } | { ok: false; error: string; extra: Record<string, unknown> }
type Toast = { id: number; text: string; tone: 'ok' | 'bad' | 'info' }

type Ctx = {
  lang: Lang
  setLang: (l: Lang) => void
  t: CrmText
  staff: Staff
  state: CrmState | null
  offline: boolean
  act: <D = Record<string, unknown>>(action: Record<string, unknown>) => Promise<ActResult<D>>
  toast: (text: string, tone?: Toast['tone']) => void
  errorText: (code: string, extra?: Record<string, unknown>) => string
  student: (id: string | undefined) => StudentRow | undefined
  group: (id: string | undefined) => GroupRow | undefined
  /** Groups this person works with: a teacher sees their own, everyone else sees all. */
  myGroups: GroupRow[]
  logout: () => void
}

const C = createContext<Ctx | null>(null)
export const useCrm = () => {
  const c = useContext(C)
  if (!c) throw new Error('useCrm outside CrmProvider')
  return c
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
export const LANG_KEY = 'aksioma-crm-lang'

export function CrmProvider({ staff, onLogout, children }: { staff: Staff; onLogout: () => void; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (typeof window !== 'undefined' && localStorage.getItem(LANG_KEY) === 'uz' ? 'uz' : 'ru'))
  const [state, setState] = useState<CrmState | null>(null)
  const [offline, setOffline] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const seenLeads = useRef<Set<string> | null>(null)
  const t = CRM[lang]
  const tRef = useRef(t)
  useEffect(() => {
    tRef.current = t
  }, [t])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((l) => [...l.slice(-3), { id, text, tone }])
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), tone === 'bad' ? 5200 : 3600)
  }, [])

  // long poll: the server answers at once on change, or 204 after 25 s of silence
  useEffect(() => {
    let stop = false
    let rev = -1
    const ctrl = new AbortController()
    ;(async () => {
      while (!stop) {
        try {
          const r = await fetch(`/api/crm/state?rev=${rev}`, { signal: ctrl.signal, cache: 'no-store' })
          if (r.status === 401) return onLogout()
          if (r.status === 204) continue
          if (!r.ok) throw new Error(String(r.status))
          const s = (await r.json()) as CrmState
          rev = s.rev
          setState(s)
          setOffline(false)
          // a request from the site pops up wherever the desk is (teachers do not handle requests)
          if (!seenLeads.current) seenLeads.current = new Set(s.leads.map((l) => l.id))
          for (const l of s.leads) {
            if (seenLeads.current.has(l.id)) continue
            seenLeads.current.add(l.id)
            if (l.stage === 'new' && staff.role !== 'teacher') toast(fill(tRef.current.toast.newLead, { name: l.name }), 'info')
          }
        } catch {
          if (stop) return
          setOffline(true)
          await sleep(2000)
        }
      }
    })()
    return () => {
      stop = true
      ctrl.abort()
    }
  }, [onLogout, toast, staff.role])

  const errorText = useCallback(
    (code: string, extra: Record<string, unknown> = {}) => fill(t.errors[code] ?? t.common.error, Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, typeof v === 'number' ? v.toLocaleString('ru-RU').replace(/,/g, ' ') : String(v)]))),
    [t],
  )

  const act = useCallback(
    async <D,>(action: Record<string, unknown>): Promise<ActResult<D>> => {
      try {
        const r = await fetch('/api/crm/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(action) })
        const out = (await r.json()) as Record<string, unknown>
        if (r.status === 401) onLogout()
        if (!r.ok) {
          const { error, ...extra } = out
          return { ok: false, error: String(error ?? 'server'), extra }
        }
        return { ok: true, data: out as D }
      } catch {
        return { ok: false, error: 'server', extra: {} }
      }
    },
    [onLogout],
  )

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    localStorage.setItem(LANG_KEY, l)
    document.documentElement.lang = l
  }, [])

  const value = useMemo<Ctx>(() => {
    const students = new Map(state?.students.map((s) => [s.id, s]) ?? [])
    const groups = new Map(state?.groups.map((g) => [g.id, g]) ?? [])
    const myGroups = (state?.groups ?? []).filter((g) => staff.role !== 'teacher' || g.teachers.includes(staff.teacher ?? ''))
    return {
      lang,
      setLang,
      t,
      staff,
      state,
      offline,
      act,
      toast,
      errorText,
      student: (id) => (id ? students.get(id) : undefined),
      group: (id) => (id ? groups.get(id) : undefined),
      myGroups,
      logout: onLogout,
    }
  }, [lang, setLang, t, staff, state, offline, act, toast, errorText, onLogout])

  return (
    <C.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[95] flex w-[380px] max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium shadow-[var(--shadow-pop)] [animation:rise_260ms_var(--ease-out)] ${x.tone === 'bad' ? 'bg-bad text-white' : 'bg-ink text-white'}`}>
            <span className={`mt-1 size-2 shrink-0 rounded-full ${x.tone === 'bad' ? 'bg-white' : x.tone === 'info' ? 'bg-red' : 'bg-[#4ade80]'}`} aria-hidden />
            {x.text}
          </div>
        ))}
      </div>
      {offline && (
        <div className="fixed top-3 left-1/2 z-[96] -translate-x-1/2 rounded-full bg-warn-bg px-4 py-2 text-[13px] font-medium text-warn shadow-[var(--shadow-lift)]" role="status">
          {t.common.offline}
        </div>
      )}
    </C.Provider>
  )
}

export type DrawerKey = 'student' | 'lead' | 'group' | 'lesson' | 'new'

/** Drawers live in the URL (?student=, ?lead=, ?group=, ?lesson=, ?new=), so links open them and Back closes them. */
export function useDrawer() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const open = useCallback(
    (key: DrawerKey, value: string, extra?: Record<string, string>) => {
      const p = new URLSearchParams()
      p.set(key, value)
      for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v)
      router.push(`${pathname}?${p.toString()}`, { scroll: false })
    },
    [router, pathname],
  )
  const close = useCallback(() => router.push(pathname, { scroll: false }), [router, pathname])
  return { params, open, close }
}

/** Detail for a drawer, fetched again whenever the live snapshot moves on. */
export function useDetail<T>(url: string | null) {
  const { state } = useCrm()
  const [data, setData] = useState<{ url: string; value: T } | null>(null)
  const [error, setError] = useState(false)
  const rev = state?.rev ?? 0
  useEffect(() => {
    if (!url) return
    let off = false
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((v: T) => {
        if (!off) {
          setData({ url, value: v })
          setError(false)
        }
      })
      .catch(() => !off && setError(true))
    return () => {
      off = true
    }
  }, [url, rev])
  return { data: data && data.url === url ? data.value : null, error }
}
