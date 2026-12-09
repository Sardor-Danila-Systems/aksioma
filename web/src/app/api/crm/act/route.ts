import type { NextRequest } from 'next/server'
import { staffAction } from '@/server/actions'
import { staffOf } from '@/server/auth'
import { resetDemo } from '@/server/db'
import { handle, json, readBody } from '@/server/http'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const staff = staffOf(req)
  if (!staff) return json({ error: 'auth' }, 401)
  const action = await readBody(req)
  return handle(() => {
    const out = staffAction(action, staff)
    if (action.type === 'demo.reset') resetDemo()
    return out
  })
}
