import type { NextRequest } from 'next/server'
import { appAction } from '@/server/actions'
import { familyOf, phoneOf } from '@/server/auth'
import { handle, json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const phone = phoneOf(req)
  if (!phone) return json({ error: 'auth' }, 401)
  const action = await readBody(req)
  // tokens are signed, not stored: signing out is the phone forgetting its token
  if (action.type === 'logout') return json({ ok: true })
  return handle(() => appAction(phone, familyOf(phone), action))
}
