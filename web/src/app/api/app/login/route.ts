import type { NextRequest } from 'next/server'
import { normalizePhone } from '@core/domain'
import { familyOf, issueOtp } from '@/server/auth'
import { json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

/**
 * Step 1 of the app login: the phone must belong to a parent or a student the desk added.
 * There is no SMS gateway in the demo, so the code comes back in the answer and the app shows it as an incoming SMS.
 */
export async function POST(req: NextRequest) {
  const { phone } = await readBody(req)
  const p = normalizePhone(String(phone ?? ''))
  if (!p) return json({ error: 'phone_invalid' }, 400)
  if (!familyOf(p).length) return json({ error: 'phone_unknown' }, 404)
  const code = issueOtp(p)
  return json({ ok: true, phone: p, demoCode: code })
}
