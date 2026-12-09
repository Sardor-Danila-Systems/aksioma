import type { NextRequest } from 'next/server'
import { staffOf } from '@/server/auth'
import { rev, waitChange } from '@/server/db'
import { LONG_POLL, json } from '@/server/http'
import { crmState } from '@/server/views'

export const dynamic = 'force-dynamic'

/** Long poll: answers at once when the data is newer than ?rev, otherwise waits for the next change (204 on timeout). */
export async function GET(req: NextRequest) {
  if (!staffOf(req)) return json({ error: 'auth' }, 401)
  const since = Number(req.nextUrl.searchParams.get('rev') ?? -1)
  if (since >= 0 && since >= rev()) {
    const changed = await waitChange(since, LONG_POLL, req.signal)
    if (!changed) return new Response(null, { status: 204 })
  }
  return json(crmState())
}
