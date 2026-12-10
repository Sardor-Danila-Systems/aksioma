/** Who is calling: staff (signed cookie), a parent's or student's phone (bearer token), or the public site. */
import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { db, secret } from './db'

export type Role = 'admin' | 'teacher' | 'director'
export const STAFF = [
  { id: 'gulnoza', role: 'admin' as Role, teacher: null as string | null, name: { ru: 'Гульноза Ахмедова', uz: 'Gulnoza Axmedova' }, title: { ru: 'Администратор', uz: 'Administrator' }, pin: '1111' },
  { id: 'nigora', role: 'teacher' as Role, teacher: 'nigora' as string | null, name: { ru: 'Нигора Рахимова', uz: 'Nigora Rahimova' }, title: { ru: 'Преподаватель математики', uz: "Matematika o'qituvchisi" }, pin: '2222' },
  { id: 'director', role: 'director' as Role, teacher: null as string | null, name: { ru: 'Руководитель центра', uz: 'Markaz rahbari' }, title: { ru: 'Директор', uz: 'Direktor' }, pin: '3333' },
]
export type StaffMember = (typeof STAFF)[number]
export const STAFF_COOKIE = 'aksioma_staff'

const sign = (v: string) => createHmac('sha256', secret()).update(v).digest('base64url').slice(0, 32)

export function staffCookie(id: string) {
  return `${id}.${sign(`staff:${id}`)}`
}

export function staffOf(req: NextRequest): StaffMember | null {
  const raw = req.cookies.get(STAFF_COOKIE)?.value
  if (!raw) return null
  const [id, sig] = raw.split('.')
  const want = sign(`staff:${id}`)
  if (!sig || sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null
  return STAFF.find((s) => s.id === id) ?? null
}

/** Students a phone may see: the parent's children, or the student themselves. */
export function familyOf(phone: string) {
  return db().students.filter((s) => s.status !== 'left' && (s.parentPhone === phone || s.phone === phone))
}

/**
 * App sessions are signed tokens ("<phone>.<signature>"), not rows in the database: any server instance can check
 * them, which matters on Vercel where requests may land on different instances.
 */
export function newToken(phone: string) {
  return `${Buffer.from(phone).toString('base64url')}.${sign(`app:${phone}`)}`
}

export function phoneOf(req: NextRequest): string | null {
  const h = req.headers.get('authorization') ?? ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  const [raw, sig] = token.split('.')
  if (!raw || !sig) return null
  const phone = Buffer.from(raw, 'base64url').toString()
  const want = sign(`app:${phone}`)
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null
  return familyOf(phone).length ? phone : null
}

// ---------- one-time codes for the app ----------

const OTP_WINDOW = 5 * 60_000
/** The code is derived from the phone and a five-minute window, so it needs no storage and survives restarts. */
const otpFor = (phone: string, w: number) => String(1000 + (parseInt(createHmac('sha256', secret()).update(`otp:${phone}:${w}`).digest('hex').slice(0, 8), 16) % 9000))

const g = globalThis as unknown as { __aksioma_tries?: Map<string, number> }
const TRIES: Map<string, number> = (g.__aksioma_tries ??= new Map())

export function issueOtp(phone: string) {
  return otpFor(phone, Math.floor(Date.now() / OTP_WINDOW))
}

/** Five wrong codes per number per window, then the number waits for the next window. */
export function checkOtp(phone: string, code: string): 'ok' | 'wrong' | 'locked' {
  const w = Math.floor(Date.now() / OTP_WINDOW)
  const key = `${phone}:${w}`
  const tries = TRIES.get(key) ?? 0
  if (tries >= 5) return 'locked'
  if (code === otpFor(phone, w) || code === otpFor(phone, w - 1)) return 'ok'
  TRIES.set(key, tries + 1)
  if (TRIES.size > 5000) TRIES.clear()
  return 'wrong'
}
