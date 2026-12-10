import type { NextRequest } from 'next/server'
import { phoneOf } from '@/server/auth'
import { rev, waitChange } from '@/server/db'
import { LONG_POLL, json } from '@/server/http'
import { maybeTick } from '@/server/sim'
import { appState } from '@/server/views'

export const dynamic = 'force-dynamic'
export const maxDuration = 30


/** The family's own data; long poll like the CRM, so a register or a payment at the desk shows up on the phone at once. */
export async function GET(req: NextRequest) {
  if (!phoneOf(req)) return json({ error: 'auth' }, 401)
  maybeTick()
  const since = Number(req.nextUrl.searchParams.get('rev') ?? -1)
  if (since >= 0 && since >= rev()) {
    const changed = await waitChange(since, LONG_POLL, req.signal)
    if (!changed) return new Response(null, { status: 204 })
  }
  const phone = phoneOf(req)
  const state = phone && appState(phone)
  return state ? json(state) : json({ error: 'auth' }, 401)
}
