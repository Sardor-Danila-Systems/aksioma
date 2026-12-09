import type { NextRequest } from 'next/server'
import { STAFF, STAFF_COOKIE, staffCookie, staffOf } from '@/server/auth'
import { json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

const view = (s: (typeof STAFF)[number]) => ({ id: s.id, role: s.role, teacher: s.teacher, name: s.name, title: s.title })

export async function GET(req: NextRequest) {
  const s = staffOf(req)
  return json({ staff: s ? view(s) : null, accounts: STAFF.map(view) })
}

export async function POST(req: NextRequest) {
  const { id, pin } = await readBody(req)
  const s = STAFF.find((x) => x.id === id)
  if (!s || s.pin !== String(pin ?? '')) return json({ error: 'pin_wrong' }, 401)
  const res = json({ staff: view(s) })
  res.headers.append('Set-Cookie', `${STAFF_COOKIE}=${staffCookie(s.id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`)
  return res
}

export async function DELETE() {
  const res = json({ ok: true })
  res.headers.append('Set-Cookie', `${STAFF_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`)
  return res
}
