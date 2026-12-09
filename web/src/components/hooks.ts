'use client'
import { useSyncExternalStore } from 'react'

const noop = () => () => {}
let firstNow: number | null = null

/** Visitor's clock: null during server render and hydration, then the time of the first client render. */
export function useClientNow(): number | null {
  return useSyncExternalStore(noop, () => (firstNow ??= Date.now()), () => null)
}

/** True only after hydration on the client. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false)
}

/** Saved name and phone of a returning visitor (localStorage); empty on the server. */
export function readSavedContact(): { name?: string; phone?: string } {
  if (typeof window === 'undefined') return {}
  try {
    return (JSON.parse(localStorage.getItem('aksioma-contact') ?? 'null') as { name?: string; phone?: string } | null) ?? {}
  } catch {
    return {}
  }
}

// A shared clock that ticks every 15 seconds: screens re-render with fresh "minutes ago" and "free seats".
let tickNow = 0
let timer: ReturnType<typeof setInterval> | null = null
const subs = new Set<() => void>()
function subscribeTick(cb: () => void) {
  subs.add(cb)
  if (!timer) {
    tickNow = Date.now()
    timer = setInterval(() => {
      tickNow = Date.now()
      subs.forEach((f) => f())
    }, 15_000)
  }
  return () => {
    subs.delete(cb)
    if (!subs.size && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}
export function useNow(): number {
  return useSyncExternalStore(subscribeTick, () => tickNow || (tickNow = Date.now()), () => 0)
}
