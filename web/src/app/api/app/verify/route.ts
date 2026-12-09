import type { NextRequest } from 'next/server'
import { normalizePhone } from '@core/domain'
import { checkOtp, familyOf, newToken } from '@/server/auth'
import { mutate, newId } from '@/server/db'
import { json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

/** Step 2: the code from the SMS. Answers with a token the app keeps in secure storage. */
export async function POST(req: NextRequest) {
  const { phone, code } = await readBody(req)
  const p = normalizePhone(String(phone ?? ''))
  if (!p || !familyOf(p).length) return json({ error: 'phone_unknown' }, 404)
  const res = checkOtp(p, String(code ?? '').replace(/\D/g, ''))
  if (res !== 'ok') return json({ error: `code_${res}` }, 400)
  const token = newToken()
  mutate((d) => {
    d.tokens[token] = p
    const now = Date.now()
    for (const s of d.students) {
      if (s.parentPhone === p && !s.parentAppAt) s.parentAppAt = now
      if (s.phone === p && !s.appAt) s.appAt = now
    }
    const first = d.students.find((s) => s.parentPhone === p || s.phone === p)
    d.feed.unshift({ id: newId('f'), at: now, kind: 'login', student: first?.id })
  })
  return json({ token })
}
