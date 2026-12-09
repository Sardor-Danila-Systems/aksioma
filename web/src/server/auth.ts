/** Who is calling: staff (signed cookie), a parent's or student's phone (bearer token), or the public site. */
import 'server-only'
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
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

export function phoneOf(req: NextRequest): string | null {
  const h = req.headers.get('authorization') ?? ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  const phone = token ? db().tokens[token] : undefined
  return phone && familyOf(phone).length ? phone : null
}

// ---------- one-time codes for the app ----------

type Otp = { code: string; until: number; tries: number }
const g = globalThis as unknown as { __aksioma_otp?: Map<string, Otp> }
const OTP: Map<string, Otp> = (g.__aksioma_otp ??= new Map())

export function issueOtp(phone: string) {
  const code = String(randomInt(1000, 10000))
  OTP.set(phone, { code, until: Date.now() + 5 * 60_000, tries: 0 })
  return code
}

export function checkOtp(phone: string, code: string): 'ok' | 'wrong' | 'expired' | 'locked' {
  const o = OTP.get(phone)
  if (!o || o.until < Date.now()) return 'expired'
  if (o.tries >= 5) return 'locked'
  if (o.code !== code) {
    o.tries++
    return 'wrong'
  }
  OTP.delete(phone)
  return 'ok'
}

export const newToken = () => randomBytes(24).toString('base64url')
