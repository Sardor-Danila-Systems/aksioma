'use client'
/** Site-wide state: language, live data from the centre (groups, free seats, next lessons), and the request flows. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SiteState } from '@core/api'
import type { Band, Diag, Goal, Lang, Subject } from '@core/types'
import { Sheet } from '@/components/Sheet'
import { BookingFlow } from './BookingSheet'
import { CallbackFlow } from './CallbackSheet'
import { SITE, type SiteText } from './text'

/** What the booking starts with: from the diagnostic, a group row, a price card or a plain button. */
export type BookingStart = {
  subject?: Subject | 'both'
  grade?: number
  goal?: Goal
  group?: string
  lesson?: string
  diag?: { band: Band; answers: number[]; result: Diag }
}

type Ctx = {
  lang: Lang
  t: SiteText
  data: SiteState | null
  failed: boolean
  refresh: () => void
  book: (start?: BookingStart) => void
  callback: () => void
  /** The diagnostic asks to be shown with this subject (from "Проверить уровень" buttons). */
  diagSubject: { subject: Subject; n: number }
  checkLevel: (subject: Subject) => void
}
const C = createContext<Ctx | null>(null)
export const useSite = () => {
  const c = useContext(C)
  if (!c) throw new Error('useSite outside SiteProvider')
  return c
}

export function SiteProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [data, setData] = useState<SiteState | null>(null)
  const [failed, setFailed] = useState(false)
  const [booking, setBooking] = useState<{ open: boolean; start?: BookingStart; key: number }>({ open: false, key: 0 })
  const [cb, setCb] = useState<{ open: boolean; key: number }>({ open: false, key: 0 })
  const [diagSubject, setDiagSubject] = useState<{ subject: Subject; n: number }>({ subject: 'math', n: 0 })

  const refresh = useCallback(() => {
    fetch('/api/public', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: SiteState) => {
        setData(d)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 20_000)
    const onVis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [refresh])

  const closeBooking = useCallback(() => setBooking((b) => ({ ...b, open: false })), [])
  const closeCb = useCallback(() => setCb((c) => ({ ...c, open: false })), [])

  const value = useMemo<Ctx>(
    () => ({
      lang,
      t: SITE[lang],
      data,
      failed,
      refresh,
      book: (start) => setBooking((b) => ({ open: true, start, key: b.key + 1 })),
      callback: () => setCb((c) => ({ open: true, key: c.key + 1 })),
      diagSubject,
      checkLevel: (subject) => setDiagSubject((d) => ({ subject, n: d.n + 1 })),
    }),
    [lang, data, failed, refresh, diagSubject],
  )

  return (
    <C.Provider value={value}>
      {children}
      <Sheet open={booking.open} onClose={closeBooking} label={SITE[lang].booking.title}>
        {booking.key > 0 && <BookingFlow key={booking.key} start={booking.start} onClose={closeBooking} />}
      </Sheet>
      <Sheet open={cb.open} onClose={closeCb} label={SITE[lang].callback.title}>
        {cb.key > 0 && <CallbackFlow key={cb.key} onClose={closeCb} />}
      </Sheet>
    </C.Provider>
  )
}
