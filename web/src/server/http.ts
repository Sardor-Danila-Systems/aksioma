import 'server-only'
import type { NextRequest } from 'next/server'
import { Fail } from './actions'

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

/** Runs a handler and turns validation failures into `{ error: code }` answers the screens can translate. */
export async function handle(fn: () => unknown) {
  try {
    return json(await fn())
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.code, ...e.extra }, e.status)
    console.error(e)
    return json({ error: 'server' }, 500)
  }
}

export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const b = await req.json()
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const LONG_POLL = 25_000
