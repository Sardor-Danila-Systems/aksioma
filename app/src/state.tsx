/**
 * Session and live data. The token sits in the secure store; the family's data comes from the centre's server by long
 * poll, so a register marked by the teacher or a payment at the desk shows up on the phone within a second, with a
 * banner like a push notification.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState as RNAppState, Text, View, StyleSheet } from 'react-native'
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Constants from 'expo-constants'
import * as SecureStore from 'expo-secure-store'
import type { AppKid, AppState } from '@core/api'
import { firstName, formatScore } from '@core/domain'
import type { Lang } from '@core/types'
import { TEXT, fill, type AppText } from './i18n'
import { C, F } from './theme'

/** The centre's server: the laptop that runs Expo (same Wi-Fi), port 5290. EXPO_PUBLIC_API_URL overrides it. */
function apiBase() {
  const env = process.env.EXPO_PUBLIC_API_URL
  if (env) return env.replace(/\/$/, '')
  const raw = Constants.expoConfig?.hostUri ?? Constants.linkingUri ?? ''
  const host = /^(?:[a-z]+:\/\/)?([^/:?#]+)/i.exec(raw)?.[1] || 'localhost'
  return `http://${host}:5290`
}
export const API = apiBase()

export type Result<D = Record<string, unknown>> = { ok: true; data: D } | { ok: false; error: string; status: number; extra: Record<string, unknown> }

export async function call<D = Record<string, unknown>>(path: string, opts: { method?: string; body?: unknown; token?: string | null; signal?: AbortSignal } = {}): Promise<Result<D>> {
  try {
    const r = await fetch(`${API}${path}`, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    })
    if (r.status === 204) return { ok: true, data: {} as D }
    const out = (await r.json().catch(() => ({}))) as Record<string, unknown>
    if (!r.ok) {
      const { error, ...extra } = out
      return { ok: false, error: String(error ?? 'server'), status: r.status, extra }
    }
    return { ok: true, data: out as D }
  } catch (e) {
    return { ok: false, error: (e as Error)?.name === 'AbortError' ? 'abort' : 'network', status: 0, extra: {} }
  }
}

type Ctx = {
  ready: boolean
  token: string | null
  lang: Lang
  t: AppText
  state: AppState | null
  offline: boolean
  signIn: (token: string) => Promise<void>
  signOut: () => Promise<void>
  setLang: (l: Lang) => void
  act: <D = Record<string, unknown>>(action: Record<string, unknown>) => Promise<Result<D>>
  toast: (text: string, tone?: 'ok' | 'bad') => void
  refresh: () => void
  /** The child on screen (parents with several children switch between them). */
  kid: AppKid | null
  setKid: (id: string) => void
}
const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [localLang, setLocalLang] = useState<Lang>('ru')
  const [state, setState] = useState<AppState | null>(null)
  const [offline, setOffline] = useState(false)
  const [kick, setKick] = useState(0)
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: 'ok' | 'bad' }[]>([])
  const [kidId, setKidId] = useState<string | null>(null)
  const prev = useRef<AppState | null>(null)
  const notifyRef = useRef<(a: AppState | null, b: AppState) => void>(() => {})
  const insets = useSafeAreaInsets()

  useEffect(() => {
    Promise.all([SecureStore.getItemAsync('aksioma-token'), SecureStore.getItemAsync('aksioma-lang')])
      .then(([tk, lg]) => {
        setToken(tk)
        if (lg === 'uz' || lg === 'ru') setLocalLang(lg)
      })
      .finally(() => setReady(true))
  }, [])

  const signOut = useCallback(async () => {
    const tk = token
    setToken(null)
    setState(null)
    await SecureStore.deleteItemAsync('aksioma-token')
    if (tk) call('/api/app/act', { body: { type: 'logout' }, token: tk })
  }, [token])

  // long poll while signed in; restarts when the app comes back to the foreground
  useEffect(() => {
    if (!token) return
    let stop = false
    let rev = -1
    const ctrl = new AbortController()
    ;(async () => {
      while (!stop) {
        const r = await call<AppState>(`/api/app/state?rev=${rev}`, { token, signal: ctrl.signal })
        if (stop) return
        if (r.ok) {
          if ('rev' in r.data) {
            rev = r.data.rev
            notifyRef.current(prev.current, r.data)
            prev.current = r.data
            setState(r.data)
          }
          setOffline(false)
        } else if (r.status === 401) {
          setToken(null)
          setState(null)
          SecureStore.deleteItemAsync('aksioma-token')
          return
        } else if (r.error !== 'abort') {
          setOffline(true)
          await sleep(2000)
        }
      }
    })()
    return () => {
      stop = true
      ctrl.abort()
    }
  }, [token, kick])

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (s) => s === 'active' && setKick((k) => k + 1))
    return () => sub.remove()
  }, [])

  const lang: Lang = state?.me.lang ?? localLang
  const t = TEXT[lang]

  const toast = useCallback((text: string, tone: 'ok' | 'bad' = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((l) => [...l.slice(-2), { id, text, tone }])
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 4200)
  }, [])

  // a register or a new score that arrives while the app is open shows as a banner, like a push notification
  useEffect(() => {
    notifyRef.current = (a, b) => {
      if (!a) return
      const tt = TEXT[b.me.lang]
      for (const k of b.kids) {
        const old = a.kids.find((x) => x.id === k.id)
        if (!old) continue
        const name = firstName(k.name)
        for (const l of k.lessons) {
          const before = old.lessons.find((x) => x.id === l.id)
          if (l.mark && before && l.mark !== before.mark) {
            const g = k.groups.find((x) => x.id === l.group)
            toast(fill(tt.live[l.mark], { name, group: g?.name[b.me.lang] ?? '' }), l.mark === 'absent' ? 'bad' : 'ok')
          }
        }
        for (const x of k.tests) if (!old.tests.some((o) => o.id === x.id)) toast(fill(tt.live.score, { name, value: formatScore(x.value, x.scale) }))
      }
    }
  }, [toast])

  const act = useCallback(
    async <D,>(action: Record<string, unknown>) => {
      const r = await call<D>('/api/app/act', { body: action, token })
      if (r.ok) setKick((k) => k + 1)
      return r
    },
    [token],
  )

  const value = useMemo<Ctx>(
    () => ({
      ready,
      token,
      lang,
      t,
      state,
      offline,
      signIn: async (tk) => {
        await SecureStore.setItemAsync('aksioma-token', tk)
        setToken(tk)
      },
      signOut,
      setLang: (l) => {
        setLocalLang(l)
        SecureStore.setItemAsync('aksioma-lang', l)
        if (token) {
          setState((s) => (s ? { ...s, me: { ...s.me, lang: l } } : s))
          call('/api/app/act', { body: { type: 'lang', lang: l }, token })
        }
      },
      act,
      toast,
      refresh: () => setKick((k) => k + 1),
      kid: state?.kids.find((k) => k.id === kidId) ?? state?.kids[0] ?? null,
      setKid: setKidId,
    }),
    [ready, token, lang, t, state, offline, signOut, act, toast, kidId],
  )

  return (
    <AppCtx.Provider value={value}>
      {children}
      <View pointerEvents="none" style={[s.toasts, { top: insets.top + 8 }]}>
        {toasts.map((x) => (
          <Animated.View key={x.id} entering={FadeInUp.springify().damping(18)} exiting={FadeOutUp} style={[s.toast, x.tone === 'bad' && { backgroundColor: C.bad }]}>
            <View style={[s.dot, { backgroundColor: x.tone === 'bad' ? C.white : '#4ade80' }]} />
            <Text style={s.toastText}>{x.text}</Text>
          </Animated.View>
        ))}
        {offline && token && (
          <View style={[s.toast, { backgroundColor: C.warnBg }]}>
            <Text style={[s.toastText, { color: C.warn }]}>{t.common.offline}</Text>
          </View>
        )}
      </View>
    </AppCtx.Provider>
  )
}

const s = StyleSheet.create({
  toasts: { position: 'absolute', left: 16, right: 16, alignItems: 'center', gap: 8, zIndex: 100 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.ink, borderRadius: 22, paddingVertical: 13, paddingHorizontal: 18, maxWidth: '100%', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  dot: { width: 8, height: 8, borderRadius: 4 },
  toastText: { color: C.white, fontFamily: F.medium, fontSize: 15, flexShrink: 1 },
})

export function useLatest<T>(value: T) {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  }, [value])
  return ref
}
