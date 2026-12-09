import type { NextRequest } from 'next/server'
import { staffOf } from '@/server/auth'
import { json } from '@/server/http'
import { analytics } from '@/server/views'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const s = staffOf(req)
  if (!s) return json({ error: 'auth' }, 401)
  if (s.role !== 'director') return json({ error: 'forbidden' }, 403)
  return json(analytics())
}
