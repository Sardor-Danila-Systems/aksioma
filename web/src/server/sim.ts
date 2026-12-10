/**
 * Keeps the demo alive while it is being shown: the timetable rolls two weeks ahead, each new month gets its bills,
 * and lessons that ended without a register get marked the way that group usually attends (switch off in settings).
 */
import 'server-only'
import { DEMO, extendLessons } from '@core/seed'
import { MIN, lessonEnd } from '@core/domain'
import type { Mark } from '@core/types'
import { activeIn, billCurrent } from './actions'
import { db, mutate } from './db'

const g = globalThis as unknown as { __aksioma_sim?: ReturnType<typeof setInterval> }
const demoKids = () => new Set(db().students.filter((s) => (Object.values(DEMO) as string[]).includes(s.parentPhone) || (s.phone && (Object.values(DEMO) as string[]).includes(s.phone))).map((s) => s.id))

function tick() {
  const d = db()
  const now = Date.now()
  if (extendLessons(d, now) || billCurrent(d, now)) mutate(() => {})
  if (!d.sim) return
  const late = d.lessons.filter((l) => !l.cancelled && !l.markedAt && lessonEnd(l) < now - 20 * MIN && lessonEnd(l) > now - 3 * 24 * 60 * MIN)
  if (!late.length) return
  const demo = demoKids()
  mutate((x) => {
    for (const l of late) {
      const lesson = x.lessons.find((y) => y.id === l.id)!
      lesson.markedAt = now
      for (const e of activeIn(x, l.group, l.start)) {
        const roll = Math.random()
        const mark: Mark = demo.has(e.student) || roll < 0.86 ? 'present' : roll < 0.93 ? 'late' : 'absent'
        x.attendance.push({ lesson: l.id, student: e.student, mark, at: now, by: l.teacher })
      }
    }
  })
}

const last = globalThis as unknown as { __aksioma_tick?: number }

/**
 * The same work on demand: serverless instances (Vercel) do not keep timers running between requests, so the state
 * routes call this; it runs at most once a minute per instance.
 */
export function maybeTick() {
  const now = Date.now()
  if (now - (last.__aksioma_tick ?? 0) < 60_000) return
  last.__aksioma_tick = now
  try {
    tick()
  } catch (e) {
    console.error('sim', e)
  }
}

export function startSim() {
  if (g.__aksioma_sim) clearInterval(g.__aksioma_sim)
  setTimeout(() => {
    try {
      tick()
    } catch (e) {
      console.error('sim', e)
    }
  }, 2000)
  g.__aksioma_sim = setInterval(() => {
    try {
      tick()
    } catch (e) {
      console.error('sim', e)
    }
  }, 60_000)
}
