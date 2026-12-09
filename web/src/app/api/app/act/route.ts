import type { NextRequest } from 'next/server'
import { appAction } from '@/server/actions'
import { familyOf, phoneOf } from '@/server/auth'
import { mutate } from '@/server/db'
import { handle, json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const phone = phoneOf(req)
  if (!phone) return json({ error: 'auth' }, 401)
  const action = await readBody(req)
  if (action.type === 'logout') {
    const token = (req.headers.get('authorization') ?? '').slice(7)
    mutate((d) => {
      delete d.tokens[token]
    })
    return json({ ok: true })
  }
  return handle(() => appAction(phone, familyOf(phone), action))
}
