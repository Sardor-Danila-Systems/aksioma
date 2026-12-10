/**
 * One in-memory database per server process, saved to .data/aksioma.json.
 * Every change goes through `mutate`, which bumps `rev` and wakes the long-polling screens
 * (CRM tabs, the site, parents' phones), so all three surfaces stay in step.
 */
import 'server-only'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { extendLessons, seed } from '@core/seed'
import type { DB } from '@core/types'

/** On Vercel the only writable place is /tmp (per instance); locally the data sits next to the app. */
const DIR = process.env.VERCEL ? '/tmp/aksioma' : join(process.cwd(), '.data')
const FILE = join(DIR, 'aksioma.json')
const SECRET_FILE = join(DIR, 'secret')

type Waiter = { rev: number; done: () => void }
type Holder = { db: DB | null; waiters: Set<Waiter>; timer: ReturnType<typeof setTimeout> | null; secret: string | null; cache: Map<string, unknown> }
const g = globalThis as unknown as { __aksioma?: Holder }
const H: Holder = (g.__aksioma ??= { db: null, waiters: new Set(), timer: null, secret: null, cache: new Map() })

function load(): DB {
  try {
    const db = JSON.parse(readFileSync(FILE, 'utf8')) as DB
    if (db.v === 2) return db
  } catch {}
  const db = seed(Date.now())
  persist(db)
  return db
}

function persist(db: DB) {
  try {
    mkdirSync(DIR, { recursive: true })
    const tmp = `${FILE}.tmp`
    writeFileSync(tmp, JSON.stringify(db))
    renameSync(tmp, FILE)
  } catch (e) {
    console.error('persist', e)
  }
}

export function db(): DB {
  if (!H.db) {
    H.db = load()
    if (extendLessons(H.db, Date.now())) persist(H.db)
  }
  return H.db
}

export const rev = () => db().rev

/** Apply a change, bump the revision, save soon, wake everyone who waits for news. */
export function mutate<R>(fn: (d: DB) => R): R {
  const d = db()
  const out = fn(d)
  d.rev += 1
  H.cache.clear()
  if (H.timer) clearTimeout(H.timer)
  H.timer = setTimeout(() => {
    H.timer = null
    persist(d)
  }, 400)
  for (const w of H.waiters) if (d.rev > w.rev) w.done()
  return out
}

/** Resolves when the revision moves past `since`, or after `ms` (true when something changed). */
export function waitChange(since: number, ms: number, signal?: AbortSignal): Promise<boolean> {
  if (db().rev > since) return Promise.resolve(true)
  return new Promise((resolve) => {
    const w: Waiter = {
      rev: since,
      done: () => {
        clearTimeout(t)
        H.waiters.delete(w)
        resolve(true)
      },
    }
    const t = setTimeout(() => {
      H.waiters.delete(w)
      resolve(false)
    }, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      H.waiters.delete(w)
      resolve(false)
    })
    H.waiters.add(w)
  })
}

/** Memoized per revision: several screens asking for the same snapshot share one computation. */
export function cached<T>(key: string, make: () => T): T {
  const k = `${db().rev}:${key}`
  if (!H.cache.has(k)) H.cache.set(k, make())
  return H.cache.get(k) as T
}

export function resetDemo() {
  return mutate((d) => {
    const fresh = seed(Date.now())
    const keepRev = d.rev
    Object.assign(d, fresh, { rev: keepRev })
  })
}

/** Server secret for signing staff cookies; created once, kept in .data. */
export function secret() {
  if (H.secret) return H.secret
  // every server instance must sign the same way (several instances on Vercel), so a deployment sets AKSIOMA_SECRET
  if (process.env.AKSIOMA_SECRET) return (H.secret = process.env.AKSIOMA_SECRET)
  try {
    H.secret = readFileSync(SECRET_FILE, 'utf8').trim()
  } catch {
    H.secret = randomBytes(32).toString('hex')
    mkdirSync(DIR, { recursive: true })
    writeFileSync(SECRET_FILE, H.secret)
  }
  return H.secret
}

export const newId = (p: string) => `${p}${randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').toLowerCase()}`
