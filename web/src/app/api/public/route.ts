import type { NextRequest } from 'next/server'
import { siteRequest } from '@/server/actions'
import { maybeTick } from '@/server/sim'
import { handle, readBody } from '@/server/http'
import { siteState } from '@/server/views'

export const dynamic = 'force-dynamic'


/** Open groups with free seats and the next lessons to pick a trial from. */
export async function GET() {
  maybeTick()
  return handle(() => siteState())
}

/** A request from the website: a trial lesson (with the diagnostic) or a call back. */
export async function POST(req: NextRequest) {
  const body = await readBody(req)
  return handle(() => siteRequest(body))
}
